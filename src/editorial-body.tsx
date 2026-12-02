import { createRef, memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { Image, View, type ViewRef } from 'nitro-ui-renderer'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { art, scenes } from './assets'
import { media } from './media'
import { maps } from './assets/editorial'
import italic from './assets/editorial/Raleway-MediumItalic.ttf'
import calloutFont from './assets/editorial/Raleway-BoldItalic.ttf'
import { strings, type Locale, type Wonder } from './data'
import { Box, center, fill, fonts, Label, palette } from './ui'

export const bronze = '#c47642'

export function articleMarkers() {
  return {
    quote: createRef<ViewRef>(),
    quoteImage: createRef<ViewRef>(),
    quoteTop: createRef<ViewRef>(),
    quoteBottom: createRef<ViewRef>(),
    construction: createRef<ViewRef>(),
    location: createRef<ViewRef>(),
    stack: createRef<ViewRef>(),
    rear: createRef<ViewRef>(),
    front: createRef<ViewRef>(),
  }
}
export type ArticleMarkers = ReturnType<typeof articleMarkers>

// Advance widths at 16pt from the bundled Raleway font (ASCII 32 through 126).
// The first two lines wrap around the drop cap. Later lines use the full column.
const advances = [
  4.08, 4.03, 4.67, 10.88, 9.9, 11.42, 10.67, 3.15, 4.3, 4.29, 5.14, 6.64, 3.6, 6.75, 3.02, 9.66, 9.79,
  6.85, 8.34, 8.54, 8.74, 8.72, 9.65, 8.56, 9.49, 9.38, 3.01, 3.28, 8.13, 7.01, 8.13, 7.62, 13.39, 10.82,
  10.66, 10.98, 11.44, 9.74, 9.42, 11.46, 11.81, 3.97, 7.7, 10.29, 9.33, 14.03, 12.35, 12.02, 9.95,
  11.98, 10.45, 9.71, 9.76, 12.08, 10.86, 16.74, 10.11, 10.42, 10.06, 4.13, 9.09, 4.13, 8.62, 8.18, 3.55,
  8.72, 9.87, 8.78, 9.95, 9.39, 5.28, 9.89, 9.33, 3.49, 3.6, 8.48, 4.35, 14.7, 9.33, 9.52, 9.87, 9.87,
  5.62, 7.73, 5.36, 9.5, 8.53, 13.01, 8.06, 8.67, 7.87, 4.14, 3.7, 4.14, 8.18,
]

function splitFirstLine(text: string, width: number) {
  let length = 0,
    boundary = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') return [text.slice(0, i), text.slice(i + 1)] as const
    if (text[i] === ' ') boundary = i
    const ideograph = /[\u3000-\u9fff\uff00-\uffef]/.test(text[i]!)
    length += advances[text.charCodeAt(i) - 32] ?? (ideograph ? 16 : 8)
    if (ideograph && length > width && i > 0) return [text.slice(0, i), text.slice(i)] as const
    if (length > width && boundary > 0)
      return [text.slice(0, boundary), text.slice(boundary + 1)] as const
  }
  return [text, ''] as const
}

function Paragraph({ text, width, caps = false }: { text: string; width: number; caps?: boolean }) {
  const copy = text
    .split('\n')
    .filter((p) => p.trim())
    .join('\n\n')
  if (!caps)
    return (
      <Label color={palette.body} lineHeight={26}>
        {copy}
      </Label>
    )
  const cap = copy.charAt(0)
  const capWidth = Math.round((advances[cap.charCodeAt(0) - 32] ?? 11) * 3.6) + 8
  const lineWidth = Math.max(48, width - capWidth - 6)
  const [first, rest] = splitFirstLine(copy.slice(1), lineWidth)
  const [second, body] = splitFirstLine(rest, lineWidth)
  return (
    <View>
      <View layout={{ flexDirection: 'row', minHeight: 52 }}>
        <View layout={{ width: capWidth }}>
          <Label color={bronze} size={54} font={fonts.quote} lineHeight={52}>
            {cap}
          </Label>
        </View>
        <Label color={palette.body} lineHeight={26} layout={{ flex: 1 }}>
          {first + '\n' + second}
        </Label>
      </View>
      {body !== '' && (
        <Label color={palette.body} lineHeight={26}>
          {body}
        </Label>
      )}
    </View>
  )
}

export function Compass({ line = palette.muted, ink = palette.muted }: { line?: string; ink?: string }) {
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View layout={{ flex: 1, height: 0.5 }} style={{ background: line }} />
      <Image
        image={art['compass-full']}
        resizeMode="contain"
        style={{ tintColor: ink }}
        layout={{ width: 32, height: 32 }}
      />
      <View layout={{ flex: 1, height: 0.5 }} style={{ background: line }} />
    </View>
  )
}

function Callout({ children }: { children: string }) {
  return (
    <View layout={{ flexDirection: 'row', gap: 16 }}>
      <View layout={{ width: 1 }} style={{ background: palette.accent }} />
      <Label color={palette.body} lineHeight={26} font={calloutFont} layout={{ flex: 1 }}>
        {children}
      </Label>
    </View>
  )
}

function PullQuote({
  wonder: w,
  width,
  marks,
}: {
  wonder: Wonder
  width: number
  marks: ArticleMarkers
}) {
  const size = Math.min(width, 330)
  return (
    <View ref={marks.quote} layout={{ paddingVertical: 100, alignItems: 'center' }}>
      <View
        layout={{ width: size, height: 500, borderWidth: 1, padding: 12 }}
        style={{
          borderColor: palette.muted,
          cornerRadius: size / 2,
          maskedCorners: ['topLeft', 'topRight'],
        }}
      >
        <View
          layout={{ flex: 1, overflow: 'hidden' }}
          style={{
            cornerRadius: (size - 24) / 2,
            maskedCorners: ['topLeft', 'topRight'],
            background: palette.paper,
          }}
        >
          <View ref={marks.quoteImage} layout={fill}>
            <Image image={scenes[w.id]['photo-2']} resizeMode="cover" layout={fill} />
          </View>
          <View layout={fill} style={{ background: 'rgba(176,153,139,.17)' }} />
        </View>
        <View layout={{ ...fill, paddingHorizontal: 24, paddingTop: 32, justifyContent: 'center' }}>
          <View ref={marks.quoteTop}>
            <Label center font={fonts.quote} color={palette.body} size={32} lineHeight={40}>
              {w.pullQuote1Top}
            </Label>
          </View>
          <View ref={marks.quoteBottom}>
            <Label center font={fonts.quote} color={palette.body} size={32} lineHeight={40}>
              {w.pullQuote1Bottom}
            </Label>
            {w.pullQuote1Author !== '' && (
              <Label center font={fonts.quote} color={palette.body} size={20} layout={{ marginTop: 16 }}>
                {'- ' + w.pullQuote1Author}
              </Label>
            )}
          </View>
        </View>
      </View>
    </View>
  )
}

function PhotoStack({
  wonder: w,
  width,
  marks,
}: {
  wonder: Wonder
  width: number
  marks: ArticleMarkers
}) {
  const size = Math.min(400, width - 16)
  return (
    <View
      ref={marks.stack}
      layout={{ height: 600, marginHorizontal: 8, width: size, alignSelf: 'center' }}
    >
      <View
        ref={marks.rear}
        layout={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: size * 0.73,
          height: 438,
          overflow: 'hidden',
        }}
        style={{ cornerRadius: size * 0.365, maskedCorners: ['topLeft', 'topRight'] }}
      >
        <Image image={scenes[w.id]['photo-3']} resizeMode="cover" layout={fill} />
      </View>
      <View
        ref={marks.front}
        layout={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: size * 0.45,
          height: 270,
          overflow: 'hidden',
        }}
        style={{ cornerRadius: size * 0.225, maskedCorners: ['bottomLeft', 'bottomRight'] }}
      >
        <Image image={scenes[w.id]['photo-4']} resizeMode="cover" layout={fill} />
      </View>
    </View>
  )
}

function VideoThumbnail({
  id,
  width,
  play,
  label,
}: {
  id: string
  width: number
  play: () => void
  label: string
}) {
  const [source, setSource] = useState<ImageLoader>()
  useEffect(() => {
    let active = true
    async function load() {
      for (const url of [
        `https://www.wonderous.info/youtube/${id}.jpg`,
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      ]) {
        try {
          const response = await fetch(url)
          if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) continue
          const data = await response.arrayBuffer()
          if (active) setSource(new ImageLoader(async () => data))
          return
        } catch {
          /* Continue to the original YouTube thumbnail. */
        }
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [id])
  return (
    <Box
      onPress={play}
      accessibilityLabel={label}
      layout={{ alignSelf: 'center', width, height: width * 0.75, ...center }}
      style={{ background: palette.dark }}
    >
      {source && <Image image={source} resizeMode="cover" layout={fill} />}
      <View
        layout={{ width: 64, height: 64, ...center }}
        style={{ background: 'rgba(30,27,24,.66)', cornerRadius: 32 }}
      >
        <Label color="#ffffff" size={34}>
          {'▶︎'}
        </Label>
      </View>
    </Box>
  )
}

type BodyProps = {
  wonder: Wonder
  locale: Locale
  width: number
  marks: ArticleMarkers
  relic: ReactNode
  slot: number
  play: () => void
  showMap: () => void
}
export const ArticleBody = memo(function ArticleBody({
  wonder: w,
  locale,
  width,
  marks,
  relic,
  slot,
  play,
  showMap,
}: BodyProps) {
  const outer = Math.min(800, width)
  const inner = Math.max(100, outer - 48)
  const mapHost = useRef<ViewRef>(null)
  useEffect(() => {
    const view = mapHost.current
    if (!view) return
    media.setMapPreview(view, w.lat, w.lng, locale, true)
    return () => media.setMapPreview(view, w.lat, w.lng, locale, false)
  }, [w.lat, w.lng, locale])
  const caps = locale === 'en'
  const paragraph = (text: string, drop: boolean) => (
    <Paragraph text={text} width={inner} caps={caps && drop} />
  )
  const divider = (name: 'construction' | 'location') => (
    <View ref={marks[name]} layout={{ paddingVertical: 96 }}>
      <Compass />
    </View>
  )
  return (
    <View style={{ background: palette.paper }} layout={{ alignItems: 'center', paddingVertical: 24 }}>
      <View layout={{ width: outer, gap: 24 }}>
        <View layout={{ paddingHorizontal: 24, gap: 24 }}>
          {slot === 0 && relic}
          {paragraph(w.historyInfo1, true)}
          <PullQuote wonder={w} width={inner} marks={marks} />
          {slot === 1 && relic}
          <Callout>{w.callout1}</Callout>
          {paragraph(w.historyInfo2, false)}
          {divider('construction')}
          {paragraph(w.constructionInfo1, true)}
          {slot === 2 && relic}
        </View>
        <View layout={{ gap: 8 }}>
          <VideoThumbnail
            key={w.videoId}
            id={w.videoId}
            width={Math.min(outer, 400)}
            play={play}
            label={w.videoCaption + '. ' + strings[locale].scrollingContentSemanticYoutube}
          />
          <Label
            size={14}
            font={italic}
            lineHeight={20}
            color={palette.caption}
            layout={{ alignSelf: 'center', width: Math.min(400, outer) - 48 }}
          >
            {w.videoCaption}
          </Label>
        </View>
        <View layout={{ paddingHorizontal: 24, gap: 24 }}>
          <Callout>{w.callout2}</Callout>
          {paragraph(w.constructionInfo2, false)}
          <PhotoStack wonder={w} marks={marks} width={inner} />
          {divider('location')}
          {paragraph(w.locationInfo1, true)}
          <View
            layout={{
              alignSelf: 'center',
              width: Math.min(300, inner),
              alignItems: 'center',
              paddingVertical: 48,
            }}
          >
            <Label center font={fonts.quote} size={86} color={bronze} lineHeight={65}>
              {'“'}
            </Label>
            <Label center font={fonts.quote} size={21} lineHeight={32} color={palette.body}>
              {w.pullQuote2}
            </Label>
            <Label center color={bronze} layout={{ marginTop: 24 }}>
              {'- ' + w.pullQuote2Author}
            </Label>
          </View>
          {paragraph(w.locationInfo2, false)}
        </View>
        <View layout={{ gap: 8 }}>
          <Box
            onPress={showMap}
            accessibilityLabel={w.mapCaption + '. ' + strings[locale].scrollingContentSemanticOpen}
            layout={{ height: outer / 1.85, overflow: 'hidden', ...center }}
            style={{ cornerRadius: 8 }}
          >
            <Image image={maps[w.id][locale]} resizeMode="cover" layout={fill} />
            <Image
              image={art['location-pin']}
              resizeMode="contain"
              layout={{ width: 28, height: 38, marginBottom: 38 }}
            />
            <View ref={mapHost} layout={fill} isUserInteractionEnabled={false} />
          </Box>
          <Label
            font={italic}
            size={14}
            lineHeight={20}
            color={palette.caption}
            layout={{ marginHorizontal: 24 }}
          >
            {w.mapCaption}
          </Label>
        </View>
        {slot === 3 && relic}
        <View layout={{ height: 150 }} />
      </View>
    </View>
  )
})
