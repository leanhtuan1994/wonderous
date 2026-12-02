import { Entrance, useMotionValue } from './motion'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Image, useSafeAreaInsets, View } from 'nitro-ui-renderer'
import { prefersReducedMotion, usePinch } from './accessibility'
import { scenes } from './assets'
import {
  getTimelineEvents,
  getWonders,
  strings,
  t,
  timelineStartYear as start,
  timelineEndYear as end,
  type Locale,
  type Wonder,
} from './data'
import { formatYear, Relic } from './editorial'
import { WonderTitle } from './home'
import { Box, center, fill, fonts, IconButton, Label, palette, Scroll, useSize, useSwipe } from './ui'

const range = end - start
const clamp = (v: number) => Math.max(start, Math.min(end, v))
const era = (yr: number) =>
  yr <= -600 ? 'eraPrehistory' : yr <= 476 ? 'eraClassical' : yr <= 1450 ? 'eraEarlyModern' : 'eraModern'

const laneFor = {
  greatWall: 0,
  pyramidsGiza: 0,
  christRedeemer: 0,
  petra: 1,
  machuPicchu: 1,
  chichenItza: 2,
  tajMahal: 2,
  colosseum: 2,
}

function Scrubber({
  wonder,
  locale,
  year,
  visible = 0.14,
  availableWidth,
  move,
}: {
  wonder: Wonder
  locale: Locale
  year?: number
  availableWidth?: number
  visible?: number
  move?: (year: number) => void
}) {
  const { width } = useSize()
  const full = year !== undefined
  const track = Math.min((availableWidth ?? width) - (full ? 64 : 48), full ? 800 : 600)
  const inset = full ? 24 : 0
  const trackWidth = track - inset * 2
  const base = useRef<number | null>(null)
  function scrub(x: number) {
    if (base.current === null) base.current = year ?? start
    move?.(clamp(base.current + (x * range) / (track * (1 - visible))))
  }
  const drag = useSwipe((x) => {
    scrub(x)
    base.current = null
  }, scrub)
  return (
    <View
      layout={{ width: track, height: full ? 80 : 50, alignSelf: 'center', overflow: 'hidden' }}
      style={{ background: full ? palette.dark : 'transparent', cornerRadius: 8 }}
      gestureRecognizers={move ? drag : undefined}
    >
      {getWonders(locale).map((w) => {
        const h = full ? 8 : 10
        const size = Math.max(8, ((w.endYr - w.startYr) / range) * trackWidth)
        return (
          <Box
            key={w.id}
            accessibilityLabel={w.title}
            onPress={move ? () => move(w.startYr) : undefined}
            layout={{
              position: 'absolute',
              left: inset + ((w.startYr - start) / range) * trackWidth,
              top: inset + (2 - laneFor[w.id]) * (h + (full ? 4 : 8)),
              width: size,
              height: h,
              borderWidth: 1,
            }}
            style={{
              cornerRadius: 8,
              borderColor: palette.muted,
              background: w.id === wonder.id ? (full ? palette.muted : w.fgColor) : 'transparent',
            }}
          />
        )
      })}
      {year !== undefined && (
        <View
          isUserInteractionEnabled={false}
          layout={{
            position: 'absolute',
            left: ((year - start) / range) * track * (1 - visible),
            height: 80,
            width: track * visible,
            borderWidth: 1,
          }}
          style={{ borderColor: 'white' }}
        />
      )}
    </View>
  )
}

export function Events({
  wonder,
  locale,
  states,
  discover,
  openTimeline,
}: {
  wonder: Wonder
  locale: Locale
  states: Record<string, number>
  discover: (id: string) => void
  openTimeline: () => void
}) {
  const safe = useSafeAreaInsets(),
    { width, height } = useSize(),
    s = strings[locale]
  const wide = width / height > 0.85
  const sideRail = width > height ? 80 : 0
  const columnWidth = wide ? (width - sideRail) / 2 : Math.min(width, 700)
  const topHeight = wide
    ? Math.max(200, Math.min(height - 200, 500))
    : Math.max(200, (height - safe.top - safe.bottom - 96) * 0.55)
  const header = (
    <View layout={{ height: topHeight, gap: 8, paddingBottom: 8 }}>
      <View
        layout={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <View
          layout={{ width: 200, height: '94%', position: 'absolute', top: 8, overflow: 'hidden' }}
          style={{ cornerRadius: 100 }}
        >
          <Image image={scenes[wonder.id].flattened} layout={fill} />
          <View
            layout={fill}
            style={{
              background: {
                type: 'linear-gradient',
                start: { x: 0, y: 0 },
                end: { x: 0, y: 1 },
                colors: ['transparent', palette.black],
              },
            }}
          />
        </View>
        <WonderTitle wonder={wonder} />
      </View>
      <Scrubber wonder={wonder} locale={locale} availableWidth={columnWidth} />
      <Label center size={14} color={palette.muted}>
        {t(locale, 'titleLabelDate', {
          fromDate: formatYear(locale, wonder.startYr),
          endDate: formatYear(locale, wonder.endYr),
        }) +
          '   •   ' +
          s[era(wonder.startYr)]}
      </Label>
    </View>
  )
  const button = (
    <Box
      accessibilityLabel={s.eventsListButtonOpenGlobal}
      onPress={openTimeline}
      layout={{ height: 64, marginHorizontal: 24, marginVertical: 16, ...center }}
      style={{ cornerRadius: 8, background: palette.dark }}
    >
      <Label font={fonts.bold} size={14}>
        {s.eventsListButtonOpenGlobal.toUpperCase()}
      </Label>
    </Box>
  )
  const list = (
    <Scroll
      layout={{ flex: 1 }}
      content={{ paddingHorizontal: 24, gap: 12, paddingTop: wide ? 90 : topHeight }}
    >
      <View
        layout={{ width: 35, height: 5, marginVertical: 8, alignSelf: 'center' }}
        style={{ background: palette.caption, cornerRadius: 4 }}
      />
      {wonder.events.map((e, index) => (
        <Entrance
          duration={0.9}
          delay={100 + index * 100}
          fromY={64}
          key={e.year}
          layout={{ padding: 16, flexDirection: 'row', gap: 13 }}
          style={{ background: palette.dark, cornerRadius: 6 }}
        >
          <View layout={{ width: 58 }}>
            <Label font={fonts.title} size={20}>
              {String(Math.abs(e.year))}
            </Label>
            <Label size={12}>{s[e.year < 0 ? 'yearBCE' : 'yearCE']}</Label>
          </View>
          <View layout={{ width: 1 }} style={{ background: palette.muted }} />
          <Label layout={{ flex: 1 }} lineHeight={24}>
            {e.description}
          </Label>
        </Entrance>
      ))}
      <Relic wonder={wonder} index={2} states={states} discover={discover} />
    </Scroll>
  )
  return (
    <View
      layout={{
        flex: 1,
        paddingLeft: sideRail,
        paddingTop: safe.top + 8,
        paddingBottom: width > height ? safe.bottom : safe.bottom + 70,
        flexDirection: wide ? 'row' : 'column',
      }}
      style={{ background: palette.black }}
    >
      {wide ? (
        <>
          <View layout={{ flex: 1, justifyContent: 'center' }}>
            {header}
            {button}
          </View>
          {list}
        </>
      ) : (
        <>
          <View layout={{ flex: 1, width: columnWidth, alignSelf: 'center', overflow: 'hidden' }}>
            <View layout={{ position: 'absolute', top: 0, left: 0, right: 0 }}>{header}</View>
            {list}
          </View>
          {button}
        </>
      )}
      <IconButton
        icon="icon-timeline"
        onPress={openTimeline}
        layout={{ position: 'absolute', right: 12, top: safe.top + 8 }}
      />
    </View>
  )
}

export function Timeline({ wonder, locale, back }: { wonder: Wonder; locale: Locale; back: () => void }) {
  const { width, height } = useSize(),
    safe = useSafeAreaInsets()
  const position = useMotionValue(wonder.startYr)
  const year = Math.round(position.value)
  const setYear = position.jump
  const [zoom, setZoom] = useState(0.5)
  const area = Math.max(160, height - safe.top - safe.bottom - 56 - 26 - 8 - 80 - 32)
  const minHeight = 1200 - area / 2
  const chartHeight = minHeight + (5500 - minHeight) * zoom
  const pinchStart = useRef<{ height: number; year: number } | null>(null)
  const pinch = usePinch((ratio, at, finished) => {
    const initial = pinchStart.current ?? { height: chartHeight, year }
    pinchStart.current = finished ? null : initial
    const next = Math.min(5500, Math.max(minHeight, initial.height * ratio))
    setZoom((next - minHeight) / (5500 - minHeight))
    setYear(Math.round(clamp(initial.year + (at - area / 2) * range * (1 / initial.height - 1 / next))))
  })
  const scale = chartHeight / range
  useLayoutEffect(() => {
    position.jump(clamp(wonder.startYr - 200 / scale))
    position.settle(wonder.startYr, 1300)
  }, [wonder.id])
  const chartWidth = Math.min(600, width),
    gap = Math.max(6, (chartWidth - 360) / 2)
  const laneWidth = (chartWidth - 116 - gap * 2) / 3
  const origin = useRef<number | null>(null)
  function shift(y: number) {
    if (origin.current === null) origin.current = year
    setYear(Math.round(clamp(origin.current - y / scale)))
  }
  const drag = useSwipe(
    (_x, y, velocityY) => {
      shift(y)
      origin.current = null
      if (Math.abs(velocityY) > 100 && !prefersReducedMotion()) {
        const distance = Math.max(-area * 2, Math.min(area * 2, velocityY * 0.18))
        position.settle(clamp(position.current.current - distance / scale), 540)
      }
    },
    (_x, y) => shift(y),
    () => {
      origin.current = null
    },
  )
  const pos = (n: number) => area / 2 + (n - year) * scale
  const entries = useMemo(() => getTimelineEvents(locale), [locale])
  const nearest = entries.reduce((a, b) => (Math.abs(a.year - year) <= Math.abs(b.year - year) ? a : b))
  const selected = Math.abs(nearest.year - year) * scale <= 10 ? nearest : undefined
  const [popup, setPopup] = useState<typeof selected>()
  useEffect(() => {
    const timer = setTimeout(() => setPopup(selected), 500)
    return () => clearTimeout(timer)
  }, [selected])
  const step = chartHeight < 800 ? 500 : chartHeight < 1500 ? 250 : 100
  const ticks = Array.from({ length: Math.floor(range / step) + 1 }, (_, i) => start + i * step).filter(
    (n) => pos(n) >= 0 && pos(n) <= area,
  )
  const roundedYear = Math.round(year / 10) * 10
  return (
    <View
      layout={{ flex: 1, paddingTop: safe.top, paddingBottom: safe.bottom + 32, alignItems: 'center' }}
      style={{ background: palette.black }}
    >
      <View layout={{ height: 56, width: '100%', ...center }}>
        <Label font={fonts.title} size={14}>
          {strings[locale].timelineTitleGlobalTimeline.toUpperCase()}
        </Label>
        <IconButton icon="icon-prev" onPress={back} layout={{ position: 'absolute', left: 16 }} />
      </View>
      <View ref={pinch} layout={{ width: chartWidth, height: area, overflow: 'hidden' }}>
        <View layout={fill} gestureRecognizers={drag}>
          {ticks.map((n) => (
            <Label
              key={n}
              size={16}
              center
              layout={{ position: 'absolute', top: pos(n) - 10, left: 0, width: 100 }}
            >
              {String(Math.abs(n))}
            </Label>
          ))}
          {getWonders(locale).map((w) => {
            const span = (w.endYr - w.startYr) * scale,
              h = Math.max(100, span),
              top = pos(w.startYr) - (h - span) / 2
            if (top > area || top + h < 0) return null
            const photoHeight = Math.min(h - 16, 160)
            const progress = Math.max(0, Math.min(1, (year - w.startYr) / (w.endYr - w.startYr)))
            return (
              <View
                key={w.id}
                layout={{
                  position: 'absolute',
                  left: 100 + laneFor[w.id] * (laneWidth + gap),
                  top,
                  width: laneWidth,
                  height: h,
                  overflow: 'hidden',
                }}
                style={{ background: w.fgColor, cornerRadius: 99 }}
              >
                <View
                  layout={{
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    top: 8 + Math.max(0, h - photoHeight - 16) * progress,
                    height: photoHeight,
                    overflow: 'hidden',
                  }}
                  style={{ cornerRadius: 99 }}
                >
                  <Image
                    image={scenes[w.id].flattened}
                    layout={fill}
                    style={{ opacity: w.id === wonder.id ? 1 : 0.6 }}
                  />
                </View>
              </View>
            )
          })}
          {entries.map(
            (e, i) =>
              Math.abs(pos(e.year) - area / 2) < area / 2 && (
                <Box
                  key={i}
                  accessibilityLabel={formatYear(locale, e.year) + ' ' + e.description}
                  onPress={() => position.settle(e.year, 600)}
                  layout={{
                    position: 'absolute',
                    left: 75,
                    top: pos(e.year) - 15,
                    width: 20,
                    height: 30,
                    ...center,
                  }}
                >
                  <View
                    layout={{ width: e === selected ? 6 : 2, height: e === selected ? 6 : 2 }}
                    style={{ cornerRadius: 4, background: palette.accent }}
                  />
                </Box>
              ),
          )}
          <View
            isUserInteractionEnabled={false}
            layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 60 }}
            style={{
              background: {
                type: 'linear-gradient',
                start: { x: 0, y: 0 },
                end: { x: 0, y: 1 },
                colors: [palette.black, '#1e1b1800'],
              },
            }}
          />
          <View
            isUserInteractionEnabled={false}
            layout={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 100 }}
            style={{
              background: {
                type: 'linear-gradient',
                start: { x: 0, y: 0 },
                end: { x: 0, y: 1 },
                colors: ['#1e1b1800', palette.black],
              },
            }}
          />
          <View
            isUserInteractionEnabled={false}
            layout={{
              position: 'absolute',
              right: 8,
              top: area / 2 - 40,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Label font={fonts.title} size={32}>
              {String(Math.abs(roundedYear))}
            </Label>
            <Label>{strings[locale][roundedYear < 0 ? 'yearBCE' : 'yearCE']}</Label>
          </View>
          {popup && (
            <Entrance
              key={popup.year}
              fromY={-12}
              isUserInteractionEnabled={false}
              layout={{
                position: 'absolute',
                left: 24,
                right: 24,
                top: 24,
                padding: 16,
                flexDirection: 'row',
                gap: 16,
              }}
              style={{ background: palette.paper }}
            >
              <View layout={{ width: 75 }}>
                <Label size={22} font={fonts.title} color={palette.black}>
                  {String(Math.abs(popup.year))}
                </Label>
                <Label size={14} color={palette.black}>
                  {strings[locale][popup.year < 0 ? 'yearBCE' : 'yearCE']}
                </Label>
              </View>
              <View layout={{ width: 1 }} style={{ background: palette.black }} />
              <Label layout={{ flex: 1 }} lineHeight={26} color={palette.black}>
                {popup.description}
              </Label>
            </Entrance>
          )}
        </View>
      </View>
      <View layout={{ height: 26, justifyContent: 'center' }}>
        <Entrance key={era(year)} fromY={5}>
          <Label>{strings[locale][era(year)]}</Label>
        </Entrance>
      </View>
      <View layout={{ height: 8 }} />
      <Scrubber
        wonder={wonder}
        locale={locale}
        year={year}
        visible={area / (chartHeight + area)}
        move={(v) => setYear(Math.round(v))}
      />
    </View>
  )
}
