import { useMemo, useState } from 'react'
import { Linking } from 'nitro-ui-core'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { Image, useSafeAreaInsets, View } from 'nitro-ui-renderer'
import { art, scenes } from './assets'
import downChevron from './assets/down-chevron.svg'
import { getWonders, strings, t, type Locale, type Wonder } from './data'
import { Illustration } from './illustration'
import {
  Box,
  center,
  Dots,
  fill,
  fonts,
  IconButton,
  Label,
  palette,
  Scroll,
  useSize,
  useSwipe,
} from './ui'

export function WonderTitle({ wonder }: { wonder: Wonder }) {
  const [first, ...rest] = wonder.title.split(' ')
  const small = /^(the|of)$/i.test(first)
  const size = ['christRedeemer', 'colosseum'].includes(wonder.id) ? 56 : 64
  return (
    <View layout={{ alignItems: 'center' }}>
      <Label font={fonts.display} size={small ? 20 : size} lineHeight={small ? 18 : 56} center>
        {small ? first.toLowerCase() : first}
      </Label>
      {rest.length > 0 &&
        (/^(the|of)$/i.test(rest[0]!) ? (
          <View layout={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Label font={fonts.display} size={20}>
              {rest[0]!}
            </Label>
            <Label font={fonts.display} size={size} lineHeight={56}>
              {rest.slice(1).join(' ')}
            </Label>
          </View>
        ) : (
          <Label font={fonts.display} size={size} lineHeight={56} center>
            {rest.join(' ')}
          </Label>
        ))}
    </View>
  )
}

const introPages = [
  ['intro-camel', 'intro-mask-1', 'introTitleJourney', 'introDescriptionNavigate'],
  ['intro-petra', 'intro-mask-2', 'introTitleExplore', 'introDescriptionUncover'],
  ['intro-statue', 'intro-mask-3', 'introTitleDiscover', 'introDescriptionLearn'],
] as const

export function Intro({ locale, finish }: { locale: Locale; finish: () => void }) {
  const [index, setIndex] = useState(0)
  const s = strings[locale],
    safe = useSafeAreaInsets(),
    small = useSize().height < 550
  const [photo, mask, title, description] = introPages[index]!
  const next = () => setIndex(Math.min(index + 1, 2))
  const swipe = useSwipe((x) => {
    if (Math.abs(x) > 30) setIndex(Math.max(0, Math.min(2, index + (x < 0 ? 1 : -1))))
  })
  const side = small ? 150 : 250
  return (
    <View
      gestureRecognizers={swipe}
      layout={{ flex: 1, paddingTop: safe.top, paddingBottom: safe.bottom, alignItems: 'center' }}
      style={{ background: palette.black }}
    >
      <View layout={{ flex: 1 }} />
      <View layout={{ height: small ? 96 : 126, ...center, gap: 8 }}>
        <Image
          image={art['compass-simple']}
          style={{ tintColor: palette.paper }}
          layout={{ width: 48, height: 48 }}
        />
        <Label size={32} font={fonts.display}>
          {s.introSemanticWonderous}
        </Label>
      </View>
      <Box
        onPress={next}
        accessibilityLabel={s.introSemanticSwipeLeft}
        layout={{ height: side, width: side, overflow: 'hidden' }}
      >
        <Image
          image={art[photo]}
          resizeMode="cover"
          layout={
            photo === 'intro-camel'
              ? { position: 'absolute', right: 0, top: 0, width: (side * 380) / 264, height: side }
              : fill
          }
        />
        <Image image={art[mask]} resizeMode="stretch" layout={fill} />
      </Box>
      <View
        layout={{ height: small ? 100 : 110, paddingHorizontal: 24, maxWidth: 400, ...center, gap: 10 }}
      >
        <Label size={24} font={fonts.display} center>
          {s[title]}
        </Label>
        <Label center lineHeight={25}>
          {s[description]}
        </Label>
      </View>
      <View layout={{ height: 55, ...center }}>
        <Dots count={3} index={index} select={setIndex} />
      </View>
      <View layout={{ flex: 2 }} />
      <View
        layout={{
          position: 'absolute',
          bottom: safe.bottom + 32,
          left: 0,
          right: 0,
          alignItems: 'center',
        }}
      >
        {index < 2 ? (
          <Box onPress={next} layout={{ minHeight: 44, ...center }}>
            <Label size={14}>{s.introSemanticSwipeLeft}</Label>
          </Box>
        ) : (
          <IconButton
            icon="icon-next-large"
            onPress={finish}
            background={palette.accent}
            layout={{ alignSelf: 'flex-end', marginRight: 32 }}
          />
        )}
      </View>
    </View>
  )
}

export function Home({
  wonder,
  locale,
  index,
  select,
  open,
}: {
  wonder: Wonder
  locale: Locale
  index: number
  select: (i: number) => void
  open: (p: 'menu' | 'details') => void
}) {
  const safe = useSafeAreaInsets(),
    { width, height } = useSize()
  const [drag, setDrag] = useState({ x: 0, zoom: 0 })
  const neighbour = getWonders(locale)[(index + (drag.x < 0 ? 1 : 7)) % 8]!
  const swipe = useSwipe(
    (x, y) => {
      setDrag({ x: 0, zoom: 0 })
      if (Math.abs(x) > Math.abs(y) && Math.abs(x) > 32) select((index + (x < 0 ? 1 : 7)) % 8)
      else if (y < -145) open('details')
    },
    (x, y) => {
      const horizontal = Math.abs(x) > Math.abs(y)
      setDrag({
        x: horizontal ? Math.max(-width, Math.min(width, x)) : 0,
        zoom: horizontal ? 0 : Math.min(1, Math.max(0, -y / 150)),
      })
    },
  )
  return (
    <View
      layout={{ flex: 1, overflow: 'hidden' }}
      style={{ background: wonder.bgColor }}
      gestureRecognizers={swipe}
    >
      <View layout={fill} style={{ translateX: drag.x }}>
        <Illustration key={wonder.id} wonder={wonder} width={width} height={height} zoom={drag.zoom} />
      </View>
      {drag.x !== 0 && (
        <View layout={fill} style={{ translateX: drag.x + (drag.x < 0 ? width : -width) }}>
          <Illustration wonder={neighbour} width={width} height={height} />
        </View>
      )}
      <IconButton
        icon="icon-menu"
        onPress={() => open('menu')}
        layout={{ position: 'absolute', left: 16, top: safe.top + 8 }}
      />
      <View
        layout={{
          position: 'absolute',
          bottom: Math.max(24, safe.bottom - 10),
          right: 0,
          left: 0,
          alignItems: 'center',
          gap: 8,
        }}
      >
        <View style={{ translateY: 18 }} layout={{ alignItems: 'center', gap: 8 }}>
          <Box
            accessibilityLabel={t(locale, 'animatedArrowSemanticSwipe', { title: wonder.title })}
            onPress={() => open('details')}
          >
            <WonderTitle wonder={wonder} />
          </Box>
          <Dots count={8} index={index} select={select} size={8} />
        </View>
        <Box
          accessibilityLabel={t(locale, 'animatedArrowSemanticSwipe', { title: wonder.title })}
          onPress={() => open('details')}
          layout={{ height: 80, width: 50, ...center }}
        >
          <Image image={downChevron} resizeMode="contain" layout={{ width: 42, height: 42 }} />
        </Box>
      </View>
    </View>
  )
}

export function Menu({
  locale,
  wonder,
  select,
  swap,
  open,
  back,
}: {
  locale: Locale
  wonder: Wonder
  select: (i: number) => void
  swap: () => void
  open: (p: 'collection' | 'timeline' | 'about') => void
  back: () => void
}) {
  const { width, height } = useSize(),
    safe = useSafeAreaInsets(),
    s = strings[locale],
    wonders = getWonders(locale)
  const side = Math.min(100, Math.max(60, width / 5))
  const backdrop = useMemo(
    () =>
      new ImageLoader(async () => {
        const original = await scenes[wonder.id].flattened.loadImage()
        const w = 40
        return original.resizeAsync(w, Math.round((w * original.height) / original.width))
      }),
    [wonder.id],
  )
  const actions = [
    ['timeline', 'icon-timeline', 'homeMenuButtonExplore'],
    ['collection', 'icon-collection', 'homeMenuButtonView'],
    ['about', 'icon-info', 'homeMenuButtonAbout'],
  ] as const
  return (
    <View layout={{ flex: 1 }} style={{ background: palette.black }}>
      <Image image={backdrop} layout={fill} style={{ opacity: 0.57 }} />
      <Scroll
        content={{
          minHeight: height,
          paddingTop: safe.top + 54,
          paddingBottom: safe.bottom + 20,
          ...center,
          gap: 10,
        }}
      >
        {[
          [0, 1, 2],
          [3, -1, 4],
          [5, 6, 7],
        ].map((row, r) => (
          <View key={r} layout={{ flexDirection: 'row', gap: 12 }}>
            {row.map((i) =>
              i < 0 ? (
                <Image
                  key="compass"
                  image={art['compass-full']}
                  resizeMode="contain"
                  style={{ tintColor: palette.paper }}
                  layout={{ width: side, height: side, padding: 16 }}
                />
              ) : (
                <Box
                  key={i}
                  accessibilityLabel={wonders[i]!.title}
                  accessibilitySelected={wonders[i]!.id === wonder.id}
                  onPress={() => select(i)}
                  layout={{
                    height: side,
                    width: side,
                    overflow: 'hidden',
                    borderWidth: wonders[i]!.id === wonder.id ? 4 : 0,
                  }}
                  style={{ cornerRadius: 8, borderColor: palette.paper }}
                >
                  <Image image={scenes[wonders[i]!.id]['wonder-button']} layout={fill} />
                </Box>
              ),
            )}
          </View>
        ))}
        <View layout={{ width: side * 3.3, marginTop: 16 }}>
          {actions.map(([page, icon, label], i) => (
            <Box
              key={page}
              accessibilityLabel={s[label]}
              onPress={() => open(page)}
              layout={{ height: 66, justifyContent: 'center' }}
            >
              {i > 0 && (
                <View
                  layout={{ height: 1, width: '100%', position: 'absolute', top: 0 }}
                  style={{ background: palette.muted }}
                />
              )}
              <View layout={{ flexDirection: 'row', gap: 10, ...center }}>
                <Image
                  image={art[icon]}
                  style={{ tintColor: palette.paper }}
                  layout={{ width: 21, height: 21 }}
                />
                <Label font={fonts.bold}>{s[label]}</Label>
              </View>
            </Box>
          ))}
        </View>
      </Scroll>
      <IconButton
        icon="icon-close"
        onPress={back}
        layout={{ position: 'absolute', top: safe.top + 8, left: 16 }}
      />
      <Box
        layout={{ position: 'absolute', top: safe.top + 8, right: 16, padding: 12 }}
        style={{ background: palette.dark, cornerRadius: 6 }}
        onPress={swap}
      >
        <Label size={14}>{s.localeSwapButton}</Label>
      </Box>
    </View>
  )
}

export function About({ locale, back }: { locale: Locale; back: () => void }) {
  const safe = useSafeAreaInsets(),
    s = strings[locale]
  const [licenses, showLicenses] = useState(false)
  const { height } = useSize()
  const dialogHeight = Math.min(licenses ? 320 : 620, height - safe.top - safe.bottom - 48)
  const heading = licenses ? (locale === 'zh' ? '许可信息' : 'Licenses') : s.appName
  const link = (text: string, url: string) => (
    <Box accessibilityLabel={text} onPress={() => void Linking.openURL(url)}>
      <Label color="#884119" lineHeight={24}>
        {text}
      </Label>
    </Box>
  )
  return (
    <View
      layout={{
        flex: 1,
        paddingTop: safe.top + 16,
        paddingBottom: safe.bottom + 16,
        paddingHorizontal: 24,
        ...center,
      }}
      style={{ background: palette.black }}
    >
      <View
        layout={{ maxWidth: 440, height: dialogHeight, width: '100%', padding: 22 }}
        style={{ background: palette.paper, cornerRadius: 8 }}
      >
        <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <Image image={art['app-logo']} resizeMode="contain" layout={{ width: 52, height: 52 }} />
          <View>
            <Label size={26} color={palette.black} font={fonts.display}>
              {heading}
            </Label>
            <Label size={14} color={palette.body}>
              {'1.0.0  ·  © 2022 gskinner'}
            </Label>
          </View>
        </View>
        <Scroll layout={{ flex: 1 }} content={{ gap: 12 }}>
          {licenses ? (
            <>
              {link(
                'Wonderous · gskinner (MIT)',
                'https://github.com/gskinnerTeam/flutter-wonderous-app/blob/main/LICENSE',
              )}
              {link('Nitro UI · Margelo (MIT)', 'https://github.com/margelo/nitro-ui/blob/main/LICENSE')}
              {link(
                locale === 'zh' ? '字体授权' : 'Font licenses',
                'https://github.com/leanhtuan1994/wonderous/tree/main/src/assets/fonts/licenses',
              )}
            </>
          ) : (
            <>
              <Label color={palette.black} lineHeight={24}>
                {s.homeMenuAboutWonderous +
                  t(locale, 'homeMenuAboutBuilt', {
                    flutterUrl: s.homeMenuAboutFlutter,
                    gskinnerUrl: s.homeMenuAboutGskinner,
                  })}
              </Label>
              <View layout={{ flexDirection: 'row', gap: 20 }}>
                {link(s.homeMenuAboutFlutter, 'https://flutter.dev')}
                {link(s.homeMenuAboutGskinner, 'https://gskinner.com/flutter')}
              </View>
              {link(
                t(locale, 'homeMenuAboutLearn', { wonderousUrl: s.homeMenuAboutApp }),
                'https://flutter.gskinner.com/wonderous/',
              )}
              {link(
                t(locale, 'homeMenuAboutSource', { githubUrl: s.homeMenuAboutRepo }),
                'https://github.com/gskinnerTeam/flutter-wonderous-app',
              )}
              {link(
                t(locale, 'privacyStatement', { privacyUrl: s.privacyPolicy }),
                'https://flutter.gskinner.com/wonderous/privacy/',
              )}
              {link(
                t(locale, 'homeMenuAboutPublic', { metUrl: s.homeMenuAboutMet }),
                'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
              )}
              {link(
                t(locale, 'homeMenuAboutPhotography', { unsplashUrl: s.homeMenuAboutUnsplash }),
                'https://unsplash.com/@gskinner/collections',
              )}
            </>
          )}
        </Scroll>
        <View layout={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 16 }}>
          {!licenses && (
            <Box onPress={() => showLicenses(true)}>
              <Label color={palette.body}>{locale === 'zh' ? '查看许可' : 'View licenses'}</Label>
            </Box>
          )}
          <Box onPress={licenses ? () => showLicenses(false) : back}>
            <Label color={palette.body}>{s.circleButtonsSemanticClose}</Label>
          </Box>
        </View>
      </View>
    </View>
  )
}
