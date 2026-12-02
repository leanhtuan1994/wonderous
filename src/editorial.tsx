import { createRef, memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimationCurve, Image, MaskedView, useSafeAreaInsets, View, type ViewRef } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { media } from './media'
import { art, scenes } from './assets'
import { VisibleTab } from './motion'
import { AccessibilityLocale, prefersReducedMotion } from './accessibility'
import { masks, badgeTitles } from './assets/editorial'
import { collectibles, strings, t, type Locale, type Wonder } from './data'
import { articleMarkers, ArticleBody, bronze, Compass, type ArticleMarkers } from './editorial-body'
import { WonderTitle } from './home'
import { Illustration } from './illustration'
import { Box, center, fill, fonts, IconButton, Label, palette, Scroll, useSize } from './ui'

export { media } from './media'

export function formatYear(locale: Locale, year: number) {
  return t(locale, 'yearFormat', {
    date: Math.abs(year) || 1,
    era: strings[locale][year < 0 ? 'yearBCE' : 'yearCE'],
  })
}

function CollectibleIcon({ icon, size }: { icon: keyof typeof art; size: number }) {
  const visible = useContext(VisibleTab)
  const navigation = useNavigation()
  const iconRef = useRef<ViewRef>(null)
  const shine = useRef<ViewRef>(null)
  useEffect(() => {
    const view = iconRef.current
    const sheen = shine.current
    if (!visible || !view || !sheen || prefersReducedMotion()) return
    let timer: ReturnType<typeof setTimeout>
    let animation: ReturnType<ViewRef['animate']> | undefined
    let glint: ReturnType<ViewRef['animate']> | undefined
    function stop() {
      clearTimeout(timer)
      animation?.stopAnimation(true)
      glint?.stopAnimation(true)
      view!.setScale(1, 1, 1)
      sheen!.setTranslation(-size, 0, 0)
    }
    function schedule() {
      stop()
      timer = setTimeout(() => {
        animation = view!.animate(0.6, AnimationCurve.EaseInOut, () => view!.setScale(1.1, 1.1, 1))
        glint = sheen!.animate(1.8, AnimationCurve.EaseInOut, () => sheen!.setTranslation(size, 0, 0))
        animation.startAnimation()
        glint.startAnimation()
        timer = setTimeout(() => {
          animation = view!.animate(0.6, AnimationCurve.EaseOut, () => view!.setScale(1, 1, 1))
          animation.startAnimation()
          timer = setTimeout(schedule, 600)
        }, 1200)
      }, 4000)
    }
    if (navigation.isFocused()) schedule()
    const focus = navigation.addListener('focus', schedule)
    const blur = navigation.addListener('blur', stop)
    return () => {
      stop()
      focus()
      blur()
    }
  }, [navigation, visible, size])
  const image = <Image image={art[icon]} resizeMode="contain" layout={fill} />
  return (
    <View ref={iconRef} layout={{ width: size, height: size }}>
      {image}
      <MaskedView layout={fill} maskElement={image} isUserInteractionEnabled={false}>
        <View
          ref={shine}
          layout={fill}
          style={{
            translateX: -size,
            background: {
              type: 'linear-gradient',
              start: { x: 0, y: 0.45 },
              end: { x: 1, y: 0.55 },
              colors: ['#ffffff00', '#ffffff88', '#ffffff00'],
            },
          }}
        />
      </MaskedView>
    </View>
  )
}

export function Relic({
  wonder,
  index,
  states,
  discover,
  size = 128,
}: {
  wonder: Wonder
  index: number
  states: Record<string, number>
  discover: (id: string) => void
  size?: number
}) {
  const locale = useContext(AccessibilityLocale)
  const relic = collectibles.filter((c) => c.wonder === wonder.id)[index]
  if (!relic || states[relic.artifactId]) return null
  return (
    <Box
      accessibilityLabel={strings[locale].collectibleItemSemanticCollectible}
      onPress={() => discover(relic.artifactId)}
      layout={{ height: size, width: size, alignSelf: 'center', ...center }}
    >
      <CollectibleIcon icon={relic.iconName} size={size * 0.8} />
    </Box>
  )
}

const arches = {
  chichenItza: masks.flatPyramid,
  christRedeemer: masks.wideArch,
  colosseum: masks.arch,
  greatWall: masks.arch,
  machuPicchu: masks.pyramid,
  petra: masks.wideArch,
  pyramidsGiza: masks.pyramid,
  tajMahal: masks.spade,
}
const sections = ['appBarTitleFactsHistory', 'appBarTitleConstruction', 'appBarTitleLocation'] as const
const icons = ['history', 'construction', 'geography'] as const
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))

const CircularBadge = memo(function CircularBadge({ index, locale }: { index: number; locale: Locale }) {
  const title = strings[locale][sections[index]!]
  const wheel = useRef<ViewRef>(null)
  const last = useRef(index)
  useLayoutEffect(() => {
    if (index === last.current || !wheel.current) return
    const view = wheel.current
    view.setRotation(index > last.current ? -150 : 150)
    const animator = view.animate(0.55, AnimationCurve.EaseInOut, () => view.setRotation(0))
    animator.startAnimation()
    last.current = index
    return () => animator.stopAnimation(true)
  }, [index])
  return (
    <View
      layout={{
        position: 'absolute',
        bottom: -1,
        left: 0,
        right: 0,
        height: 100,
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        layout={{ position: 'absolute', top: 40, left: 0, right: 0, bottom: 0 }}
        style={{ background: palette.paper }}
      />
      <View
        ref={wheel}
        layout={{ width: 190, height: 190 }}
        style={{ background: palette.paper, cornerRadius: 95 }}
      >
        <Label
          center
          size={16}
          color={palette.paper}
          layout={{ position: 'absolute', width: 170, top: 51, left: 10 }}
        >
          {title}
        </Label>
        <Image image={badgeTitles[locale][index]} resizeMode="contain" layout={fill} />
      </View>
      <Image
        image={art[icons[index]!]}
        resizeMode="contain"
        layout={{ position: 'absolute', bottom: 20, width: 32, height: 32 }}
      />
    </View>
  )
})

function viewMarkers() {
  return {
    root: createRef<ViewRef>(),
    origin: createRef<ViewRef>(),
    title: createRef<ViewRef>(),
    hero: createRef<ViewRef>(),
    header: createRef<ViewRef>(),
    back: createRef<ViewRef>(),
    article: articleMarkers(),
  }
}

function scrollEffects(m: ArticleMarkers, viewportY: number, viewportHeight: number) {
  const q = m.quote.current?.getFrameInWindow()
  if (q && q.y - viewportY <= viewportHeight && q.y + q.height >= viewportY) {
    const progress = clamp((viewportHeight - q.y + viewportY) / (viewportHeight * 0.85))
    const dy = 275 * (1 - progress)
    m.quoteTop.current?.setTranslation(0, -dy, 0)
    m.quoteBottom.current?.setTranslation(0, dy, 0)
    if (m.quoteImage.current) m.quoteImage.current.opacity = 1 - 0.7 * progress
  }
  const stack = m.stack.current?.getFrameInWindow()
  if (stack && stack.y - viewportY <= viewportHeight && stack.y + stack.height >= viewportY) {
    const visible = clamp((viewportHeight - stack.y + viewportY) / Math.max(1, stack.height), 0, 3)
    m.rear.current?.setTranslation(0, 438 * (-0.1 + 0.2 * visible), 0)
    m.front.current?.setTranslation(0, -270 * 0.14 * visible, 0)
  }
}

function PinnedHeader({
  w,
  locale,
  width,
  height,
  maxHeight,
  minHeight,
  left,
  markers,
  active,
  back,
}: {
  w: Wonder
  locale: Locale
  width: number
  height: number
  maxHeight: number
  minHeight: number
  left: number
  markers: ReturnType<typeof viewMarkers>
  active: boolean
  back: () => void
}) {
  const navigation = useNavigation()
  const safe = useSafeAreaInsets()
  const [geometry, update] = useState({
    top: height,
    height: maxHeight,
    section: 0,
    opacity: 0.4,
    scale: 1.35,
  })
  const onBack = useRef(back)
  onBack.current = back
  useEffect(() => {
    if (!active) return
    let timer: ReturnType<typeof setInterval> | undefined
    let lastPosition = Number.NaN
    let lastAnchor = Number.NaN
    let popped = false
    function measure() {
      const root = markers.root.current?.getFrameInWindow()
      const anchor = markers.header.current?.getFrameInWindow()
      const origin = markers.origin.current?.getFrameInWindow()
      if (!root || !anchor || !origin || anchor.height <= 0 || root.width <= 0) return
      const offset = Math.round(root.y - origin.y)
      const y = Math.round(anchor.y - root.y)
      if (offset === lastPosition && y === lastAnchor) return
      lastPosition = offset
      lastAnchor = y
      if (offset < -110 && !popped) {
        popped = true
        onBack.current()
        return
      }
      if (markers.hero.current) markers.hero.current.opacity = clamp(1 - offset / 700)
      if (markers.title.current) {
        const displacement = Math.max(0, offset * 0.3)
        markers.title.current.setTranslation(0, displacement, 0)
        markers.title.current.opacity = clamp(1 - displacement / 150)
      }
      if (markers.back.current) {
        markers.back.current.opacity = offset > 0 ? 0 : 1
        markers.back.current.isUserInteractionEnabled = offset <= 0
      }
      const sectionLine = root.y + height / 2
      const a = markers.article.construction.current?.getFrameInWindow()
      const b = markers.article.location.current?.getFrameInWindow()
      const section = b && b.y <= sectionLine ? 2 : a && a.y <= sectionLine ? 1 : 0
      const pinned = Math.max(minHeight, maxHeight + Math.min(0, y))
      const top = Math.max(0, y)
      const opacity = clamp(0.4 + offset / 1500)
      const scale = 1.35 - 0.35 * clamp((height - top) / (2 * pinned))
      update((prev) =>
        prev.top === top &&
        prev.height === pinned &&
        prev.section === section &&
        prev.opacity === opacity &&
        prev.scale === scale
          ? prev
          : { top, height: pinned, section, opacity, scale },
      )
      scrollEffects(markers.article, root.y, height)
    }
    function start() {
      if (timer !== undefined) return
      measure()
      timer = setInterval(measure, 32)
    }
    function stop() {
      if (timer !== undefined) clearInterval(timer)
      timer = undefined
    }
    if (navigation.isFocused()) start()
    const focus = navigation.addListener('focus', start)
    const blur = navigation.addListener('blur', stop)
    return () => {
      stop()
      focus()
      blur()
    }
  }, [active, markers, height, maxHeight, minHeight, navigation])
  const compact = geometry.height < 300
  const photoWidth = compact ? width : Math.min(width, 800)
  const photoHeight = Math.min(Math.max(1, geometry.height - 50), (photoWidth * 688) / 600)
  const image = (
    <View layout={fill} style={{ opacity: geometry.opacity, scale: geometry.scale }}>
      <Image image={scenes[w.id]['photo-1']} resizeMode="cover" layout={fill} />
    </View>
  )
  return (
    <View
      isUserInteractionEnabled={false}
      layout={{
        position: 'absolute',
        left,
        right: 0,
        top: geometry.top,
        height: geometry.height,
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      <View
        layout={{
          width: photoWidth,
          height: photoHeight,
          marginTop: geometry.height - photoHeight - 50,
          overflow: 'hidden',
        }}
      >
        {compact ? (
          image
        ) : (
          <MaskedView
            layout={fill}
            maskElement={
              <>
                <Image
                  image={arches[w.id]}
                  resizeMode="stretch"
                  layout={{ width: photoWidth, height: photoWidth }}
                />
                <View layout={{ flex: 1, minHeight: 1 }} style={{ background: '#ffffff' }} />
              </>
            }
          >
            {image}
          </MaskedView>
        )}
      </View>
      {compact && <View layout={fill} style={{ background: w.bgColor, opacity: 0.8 }} />}
      <CircularBadge locale={locale} index={geometry.section} />
      {compact && safe.top > 0 && (
        <View
          layout={{ position: 'absolute', left: 0, right: 0, height: safe.top, top: 0 }}
          style={{ background: w.bgColor, opacity: 0.15 }}
        />
      )}
    </View>
  )
}

export function Editorial({
  wonder: w,
  locale,
  states,
  discover,
  back,
  active = true,
}: {
  wonder: Wonder
  locale: Locale
  states: Record<string, number>
  discover: (id: string) => void
  back: () => void
  active?: boolean
}) {
  const safe = useSafeAreaInsets()
  const { width, height } = useSize()
  const markers = useMemo(viewMarkers, [w.id])
  const rail = width > height ? 80 : 0
  const contentWidth = Math.max(1, width - rail)
  const hero = height < 525 ? 150 : height < 700 ? 250 : 280
  const maxHeight = Math.min(contentWidth, 800) * 1.2 + safe.top
  const minHeight = (height < 700 ? 80 : 150) + safe.top
  const slot = {
    chichenItza: 0,
    colosseum: 0,
    pyramidsGiza: 1,
    petra: 1,
    machuPicchu: 2,
    christRedeemer: 2,
    tajMahal: 3,
    greatWall: 3,
  }[w.id]
  return (
    <View ref={markers.root} layout={{ flex: 1 }} style={{ background: w.bgColor }}>
      <View
        ref={markers.hero}
        layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: hero, overflow: 'visible' }}
      >
        <Illustration wonder={w} width={width} height={hero} short />
      </View>
      <Scroll layout={{ marginLeft: rail }}>
        <View ref={markers.origin} layout={{ height: hero }} />
        <View
          ref={markers.title}
          layout={{
            alignSelf: 'center',
            width: Math.min(contentWidth, 800),
            paddingTop: 54,
            paddingHorizontal: 16,
            alignItems: 'center',
          }}
        >
          <View
            layout={{
              alignSelf: 'stretch',
              flexDirection: 'row',
              gap: 16,
              alignItems: 'center',
              marginBottom: 24,
            }}
          >
            <View layout={{ height: 0.5, flex: 1 }} style={{ background: w.fgColor }} />
            <Label font={fonts.title} size={14}>
              {w.subTitle.toUpperCase()}
            </Label>
            <View layout={{ height: 0.5, flex: 1 }} style={{ background: w.fgColor }} />
          </View>
          <WonderTitle wonder={w} />
          <Label center font={fonts.title} lineHeight={26} layout={{ marginTop: 8, marginBottom: 24 }}>
            {w.regionTitle.toUpperCase()}
          </Label>
          <View layout={{ width: '100%' }}>
            <Compass line={w.fgColor} ink={palette.paper} />
          </View>
          <Label
            center
            font={fonts.bold}
            size={14}
            lineHeight={23}
            layout={{ marginTop: 16, marginBottom: 16 }}
          >
            {t(locale, 'titleLabelDate', {
              fromDate: formatYear(locale, w.startYr),
              endDate: formatYear(locale, w.endYr),
            })}
          </Label>
        </View>
        <View ref={markers.header} layout={{ height: maxHeight }} />
        <ArticleBody
          wonder={w}
          locale={locale}
          width={contentWidth}
          marks={markers.article}
          slot={slot}
          relic={<Relic wonder={w} index={0} states={states} discover={discover} />}
          play={() => media.showVideo(w.videoId)}
          showMap={() => media.showMap(w.lat, w.lng, w.title)}
        />
      </Scroll>
      <PinnedHeader
        w={w}
        locale={locale}
        markers={markers}
        width={contentWidth}
        left={rail}
        height={height}
        minHeight={minHeight}
        maxHeight={maxHeight}
        active={active}
        back={back}
      />
      <View
        ref={markers.back}
        layout={{ position: 'absolute', top: 16, ...(rail ? { right: 16 } : { left: 16 }) }}
      >
        <IconButton
          icon="icon-north"
          accessibilityLabel={strings[locale].wonderDetailsTabSemanticBack}
          onPress={back}
        />
      </View>
    </View>
  )
}
