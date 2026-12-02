import { prefersReducedMotion } from './accessibility'
import { wrapPage } from './paging'
import { Entrance, useMotionValue, usePager } from './motion'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  createListDataSource,
  Image,
  List,
  TextInput,
  useSafeAreaInsets,
  View,
  type TextInputRef,
} from 'nitro-ui-renderer'
import { MMKV } from 'nitro-mmkv'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { art } from './assets'
import { media } from './editorial'
import {
  artifactImageUrl,
  collectibles,
  getWonders,
  highlights,
  strings,
  t,
  timelineStartYear,
  timelineEndYear,
  type Locale,
  type SearchEntry,
  type Wonder,
} from './data'
import {
  Box,
  Button,
  center,
  fill,
  fonts,
  IconButton,
  Label,
  palette,
  Scroll,
  useSize,
  useSwipe,
  type Layout,
} from './ui'

type Page = 'artifacts' | 'search' | 'artifact' | 'collection' | 'found'
type MuseumProps = {
  page: Page
  locale: Locale
  wonder: Wonder
  artifactId?: string
  states: Record<string, number>
  open: (page: Exclude<Page, 'artifacts'>, id?: string) => void
  back: () => void
  mark: (id: string, state: number) => void
  reset: () => void
}

type MuseumRecord = {
  objectID: number
  title: string
  culture?: string
  primaryImage?: string
  primaryImageSmall?: string
  objectDate?: string
  period?: string
  country?: string
  medium?: string
  dimensions?: string
  classification?: string
}

const metadata = new Map<string, Promise<MuseumRecord>>()

function getRecord(id: string): Promise<MuseumRecord> {
  const cached = metadata.get(id)
  if (cached) return cached
  const pending = (async () => {
    for (const url of [
      `https://www.wonderous.info/met/${id}.json`,
      `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`,
    ]) {
      try {
        const response = await fetch(url)
        if (!response.ok) continue
        const data = (await response.json()) as MuseumRecord & { dimension?: string }
        if (String(data.objectID) === id && typeof data.title === 'string') {
          return {
            ...data,
            dimensions: data.dimension || (typeof data.dimensions === 'string' ? data.dimensions : ''),
          }
        }
      } catch {
        /* Try the other copy of this object. */
      }
    }
    throw new Error('Museum object unavailable')
  })()
  metadata.set(id, pending)
  void pending.catch(() => metadata.delete(id))
  return pending
}

// Keep duplicate masonry slices and the carousel backdrop on the same in-flight request.
const imageRequests = new Map<string, Promise<ImageLoader>>()

function loadMuseumImage(id: string, size: 'small' | 'medium' | 'full'): Promise<ImageLoader> {
  const key = id + size
  const cached = imageRequests.get(key)
  if (cached) return cached
  async function loadBytes() {
    try {
      const res = await fetch(artifactImageUrl(id, size))
      if (res.ok && res.headers.get('content-type')?.startsWith('image/')) return await res.arrayBuffer()
    } catch {
      /* The museum also serves the original public-domain image. */
    }
    const data = await getRecord(id)
    const url =
      size === 'small'
        ? data.primaryImageSmall || data.primaryImage
        : data.primaryImage || data.primaryImageSmall
    if (!url) throw new Error('Museum image unavailable')
    const res = await fetch(url)
    if (!res.ok) throw new Error('Museum image unavailable')
    return res.arrayBuffer()
  }
  const pending = loadBytes().then((bytes) => new ImageLoader(async () => bytes))
  imageRequests.set(key, pending)
  void pending.then(
    () => imageRequests.delete(key),
    () => imageRequests.delete(key),
  )
  return pending
}

function MuseumImage({
  id,
  size = 'small',
  layout,
  mode = 'cover',
  onAspect,
}: {
  id: string
  size?: 'small' | 'medium' | 'full'
  layout?: Layout
  mode?: 'cover' | 'contain'
  onAspect?: (ratio: number) => void
}) {
  const key = id + size
  const [source, setSource] = useState<{ key: string; loader: ImageLoader }>()
  useEffect(() => {
    let active = true
    loadMuseumImage(id, size).then(
      (loader) => {
        if (!active) return
        setSource({ key, loader })
        if (onAspect)
          void loader.loadImage().then(
            (image) => {
              if (active && image.height > 0) onAspect(image.width / image.height)
            },
            () => {},
          )
      },
      () => {
        if (active) setSource(undefined)
      },
    )
    return () => {
      active = false
    }
  }, [id, size, key, onAspect])
  return source?.key === key ? (
    <Image image={source.loader} recyclingKey={key} resizeMode={mode} layout={layout ?? fill} />
  ) : (
    <View layout={layout ?? fill} />
  )
}

function Header({
  title,
  subtitle,
  back,
  search,
}: {
  title?: string
  subtitle?: string
  back?: () => void
  search?: () => void
}) {
  const insets = useSafeAreaInsets()
  return (
    <View
      layout={{
        paddingTop: insets.top,
        minHeight: insets.top + 58,
        justifyContent: 'center',
        paddingHorizontal: 52,
      }}
    >
      {title && (
        <Label center size={16} font={fonts.bold}>
          {title.toUpperCase()}
        </Label>
      )}
      {subtitle && (
        <Label center size={14} color={palette.muted}>
          {subtitle}
        </Label>
      )}
      {back && (
        <IconButton
          icon="icon-prev"
          onPress={back}
          layout={{ position: 'absolute', top: insets.top + 7, left: 12 }}
        />
      )}
      {search && (
        <IconButton
          icon="icon-search"
          onPress={search}
          layout={{ position: 'absolute', top: insets.top + 7, right: 12 }}
        />
      )}
    </View>
  )
}

function Carousel({ wonder, locale, open }: MuseumProps) {
  const dimensions = useSize()
  const inset = useSafeAreaInsets()
  const height = dimensions.height
  const landscape = dimensions.width > height
  const width = Math.max(1, dimensions.width - (landscape ? 80 : 0))
  const gallery = highlights.filter((artifact) => artifact.wonder === wonder.id)
  const itemWidth = Math.min(400, Math.max(250, height - 200 - height / 2.75)) * 0.666
  const pager = usePager(9999, itemWidth, gallery.length, true)
  const current = gallery[pager.index]!
  const swipe = useSwipe(
    (x) => pager.release(x),
    (x) => pager.drag(x),
    pager.cancel,
  )
  const short = height <= 800
  return (
    <View
      layout={{
        flex: 1,
        paddingLeft: landscape ? 80 : 0,
        paddingBottom: landscape ? inset.bottom : 74 + inset.bottom,
        overflow: 'hidden',
      }}
      style={{ background: palette.black }}
    >
      <View layout={fill} style={{ opacity: 0.18 }}>
        <MuseumImage id={current.artifactId} />
      </View>
      <View
        layout={{ ...fill, top: '48%', left: -width, right: -width, bottom: -width * 2 }}
        style={{ background: '#ddd2ca', cornerRadius: width * 1.4 }}
      />
      <Header title={strings[locale].artifactsTitleArtifacts} search={() => open('search')} />
      <View layout={{ flex: 1, justifyContent: 'center' }} gestureRecognizers={swipe}>
        {[-2, -1, 0, 1, 2].map((delta) => {
          const slot = Math.round(pager.page) + delta
          const offset = slot - pager.page
          const distance = Math.min(1, Math.abs(offset))
          const entry = gallery[wrapPage(slot, gallery.length)]!
          const w = itemWidth * (1 - 0.2 * distance) - 20
          const h = w + itemWidth * 0.5 * (1 - distance)
          return (
            <Box
              key={slot}
              accessibilityLabel={entry.title}
              onPress={() =>
                slot !== Math.round(pager.page) ? pager.go(slot) : open('artifact', entry.artifactId)
              }
              layout={{
                position: 'absolute',
                left: (width - w) / 2 + offset * itemWidth,
                top: '50%',
                marginTop: -h / 2 + itemWidth * 0.5 * distance,
                width: w,
                height: h,
                padding: 7,
                borderWidth: 1,
              }}
              style={{ cornerRadius: w / 2, borderColor: palette.paper }}
            >
              <View
                layout={{ flex: 1, overflow: 'hidden' }}
                style={{ background: '#a79e96', cornerRadius: w / 2 }}
              >
                <MuseumImage id={entry.artifactId} />
              </View>
            </Box>
          )
        })}
      </View>
      <View
        layout={{
          height: Math.max(152, height / 2.75 - 75),
          paddingHorizontal: 24,
          paddingTop: 12,
          paddingBottom: 18,
          justifyContent: 'space-between',
        }}
      >
        <Entrance key={current.artifactId} fromY={8}>
          <Box onPress={() => open('artifact', current.artifactId)}>
            <Label center font={fonts.display} color={palette.black} size={30}>
              {current.title}
            </Label>
            {!short && (
              <Label center color={palette.body}>
                {current.date || '--'}
              </Label>
            )}
          </Box>
        </Entrance>
        {!short && (
          <View layout={{ flexDirection: 'row', ...center }}>
            {gallery.map((_, i) => (
              <Box
                key={i}
                onPress={() => pager.go(Math.round(pager.page) + i - pager.index)}
                accessibilitySelected={i === pager.index}
                accessibilityLabel={t(locale, 'appPageSemanticSwipe', {
                  pageTitle: strings[locale].artifactsSemanticArtifact,
                  current: i + 1,
                  total: gallery.length,
                })}
                layout={{ padding: 5 }}
              >
                <View
                  layout={{ width: i === pager.index ? 16 : 6, height: 6 }}
                  style={{ cornerRadius: 3, background: palette.caption }}
                />
              </Box>
            ))}
          </View>
        )}
        <Button onPress={() => open('search')}>
          {strings[locale].artifactsButtonBrowse.toUpperCase()}
        </Button>
      </View>
    </View>
  )
}

type Tile = { item: SearchEntry; left: number; top: number; height: number }
type Band = { tiles: Tile[]; height: number; top: number }
function Results({
  results,
  width,
  open,
}: {
  results: SearchEntry[]
  width: number
  open: MuseumProps['open']
}) {
  const cols = Math.max(1, Math.ceil(width / 300))
  const tileWidth = Math.max(1, (width - 12 * (cols + 1)) / cols)
  const source = useMemo(() => {
    const ends = new Array<number>(cols).fill(12)
    const bands: Band[] = []
    const bandHeight = 440
    for (const item of results) {
      const col = ends.indexOf(Math.min(...ends))
      const top = ends[col]!
      const ratio = item.aspectRatio === 0 ? (item.id % 10) / 15 + 0.6 : Math.max(0.5, item.aspectRatio)
      const tile = { item, top, left: 12 + col * (tileWidth + 12), height: tileWidth / ratio }
      ends[col] = top + tile.height + 12
      const lastBand = Math.floor((ends[col]! - 1) / bandHeight)
      for (let index = Math.floor(top / bandHeight); index <= lastBand; index++) {
        const band = (bands[index] ??= { top: index * bandHeight, height: bandHeight, tiles: [] })
        band.tiles.push(tile)
      }
    }
    const last = bands[bands.length - 1]
    if (last) last.height = Math.max(...ends) - last.top
    const ds = createListDataSource<{ band: Band }>()
    ds.replaceData(
      bands.map((band, index) => ({
        type: 'band',
        key: String(index),
        data: band,
        height: band.height,
      })),
    )
    return ds
  }, [results, cols, tileWidth])
  return (
    <List
      dataSource={source}
      layout={{ flex: 1 }}
      contentPadding={{ bottom: 80 }}
      renderers={{
        band: ({ item: { data } }) => (
          <View layout={{ height: data.height, overflow: 'hidden' }}>
            {data.tiles.map((tile) => (
              <Box
                key={tile.item.id + '-' + tile.top}
                accessibilityLabel={tile.item.title}
                onPress={() => open('artifact', String(tile.item.id))}
                layout={{
                  position: 'absolute',
                  width: tileWidth,
                  height: tile.height,
                  left: tile.left,
                  top: tile.top - data.top,
                  overflow: 'hidden',
                }}
                style={{ background: palette.black, cornerRadius: 8 }}
              >
                <MuseumImage id={String(tile.item.id)} />
              </Box>
            ))}
          </View>
        ),
      }}
    />
  )
}

function formattedYear(locale: Locale, year: number) {
  return t(locale, 'yearFormat', {
    date: Math.abs(year) || 1,
    era: strings[locale][year < 0 ? 'yearBCE' : 'yearCE'],
  })
}

function RangeHandle({
  year,
  min,
  max,
  width,
  onChange,
  right = false,
}: {
  year: number
  min: number
  max: number
  width: number
  onChange: (n: number) => void
  right?: boolean
}) {
  const origin = useRef<number | null>(null)
  const span = timelineEndYear - timelineStartYear
  const update = (x: number) => {
    origin.current ??= year
    onChange(Math.max(min, Math.min(max, Math.round(origin.current + (x * span) / width))))
  }
  const drag = useSwipe((x) => {
    update(x)
    origin.current = null
  }, update)
  return (
    <View
      gestureRecognizers={drag}
      layout={{
        position: 'absolute',
        left: ((year - timelineStartYear) / span) * width - 15,
        bottom: 0,
        width: 30,
        height: 50,
        ...center,
      }}
    >
      <View
        layout={{ width: 18, height: 50, ...center }}
        style={{ background: '#d4ceca', cornerRadius: 5 }}
      >
        <Label size={21} color={palette.dark}>
          {right ? '›' : '‹'}
        </Label>
      </View>
    </View>
  )
}

function DateRange({
  start,
  end,
  setStart,
  setEnd,
  rows,
  width,
  locale,
  expanded,
  toggle,
  wonder,
}: {
  start: number
  end: number
  setStart: (n: number) => void
  setEnd: (n: number) => void
  rows: SearchEntry[]
  width: number
  locale: Locale
  expanded: boolean
  toggle: () => void
  wonder: Wonder
}) {
  const inset = useSafeAreaInsets().bottom
  const panel = useMotionValue(expanded ? 1 : 0)
  useLayoutEffect(() => {
    panel.settle(expanded ? 1 : 0, 300)
  }, [expanded])
  const progress = panel.value
  const available = Math.max(1, width - 56)
  const span = timelineEndYear - timelineStartYear
  const x = (year: number) => (available * (year - timelineStartYear)) / span
  const stripeCounts = useMemo(() => {
    const counts = new Map<number, number>()
    for (const row of rows) {
      const px = Math.round(((row.year - timelineStartYear) * available) / span)
      counts.set(px, (counts.get(px) ?? 0) + 1)
    }
    return [...counts]
  }, [rows, available, span])
  const origin = useRef<[number, number] | null>(null)
  function shift(dx: number) {
    const [a, b] = (origin.current ??= [start, end])
    const delta = Math.round(
      Math.max(timelineStartYear - a, Math.min(timelineEndYear - b, (dx * span) / available)),
    )
    setStart(a + delta)
    setEnd(b + delta)
  }
  const middleDrag = useSwipe((dx) => {
    shift(dx)
    origin.current = null
  }, shift)
  const tracks = [
    ['greatWall', 'pyramidsGiza', 'christRedeemer'],
    ['petra', 'machuPicchu'],
    ['chichenItza', 'tajMahal', 'colosseum'],
  ]
  return (
    <View
      layout={{
        position: 'absolute',
        left: 48 * (1 - progress),
        right: 48 * (1 - progress),
        bottom: Math.max(inset, 12) * (1 - progress),
        paddingHorizontal: 28,
        paddingTop: 8,
        paddingBottom: 8 + (Math.max(inset, 14) - 8) * progress,
      }}
      style={{ background: '#201d1b', cornerRadius: 12 }}
    >
      <Box onPress={toggle} layout={{ height: 40, ...center }}>
        <Label center font={fonts.title} color={palette.paper}>
          {formattedYear(locale, start) + '  –  ' + formattedYear(locale, end)}
        </Label>
      </Box>
      {progress > 0 && (
        <View
          isUserInteractionEnabled={expanded}
          layout={{ height: 50 * progress, overflow: expanded && progress === 1 ? 'visible' : 'hidden' }}
          style={{ background: palette.black }}
        >
          {stripeCounts.map(([left, n]) => (
            <View
              key={left}
              layout={{ position: 'absolute', left, width: 2, height: 50 }}
              style={{ background: palette.accent, opacity: 1 - 0.75 ** n }}
            />
          ))}
          {getWonders(locale).map((w) => {
            const actual = x(w.endYr) - x(w.startYr)
            const size = Math.max(16, actual)
            const track = tracks.findIndex((ids) => ids.includes(w.id))
            return (
              <View
                key={w.id}
                layout={{
                  position: 'absolute',
                  bottom: 9 + track * 10,
                  left: x(w.startYr) - (size - actual) / 2,
                  width: size,
                  height: 5,
                }}
                style={{
                  background: palette.paper,
                  opacity: w.id === wonder.id ? 0.8 : 0.25,
                  cornerRadius: 3,
                }}
              />
            )
          })}
          <View
            gestureRecognizers={middleDrag}
            layout={{
              position: 'absolute',
              left: x(start),
              width: x(end) - x(start),
              height: 50,
              borderWidth: 2,
            }}
            style={{ borderColor: palette.paper }}
          />
          <RangeHandle
            year={start}
            min={timelineStartYear}
            max={end - 500}
            width={available}
            onChange={setStart}
          />
          <RangeHandle
            year={end}
            min={start + 500}
            max={timelineEndYear}
            width={available}
            onChange={setEnd}
            right
          />
        </View>
      )}
    </View>
  )
}

const museumPreferences = new MMKV({ id: 'wonderous' })
function Search({ wonder, locale, back, open }: MuseumProps) {
  const s = strings[locale]
  const { width } = useSize()
  const [query, setQuery] = useState('')
  const [suggest, setSuggest] = useState(false)
  const [expanded, setExpanded] = useState(() => museumPreferences.getBoolean('searchPanelOpen') ?? true)
  const [dismissed, setDismissed] = useState(
    () => museumPreferences.getBoolean('searchLanguageNoticeDismissed') ?? false,
  )
  const [start, setStart] = useState(wonder.artifactStartYr)
  const [end, setEnd] = useState(wonder.artifactEndYr)
  const textInput = useRef<TextInputRef>(null)
  const matching = useMemo(() => {
    if (!query.trim()) return wonder.searchData
    const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp('\\b' + escaped + 's?\\b', 'i')
    return wonder.searchData.filter((row) => pattern.test(row.title) || pattern.test(row.keywords))
  }, [query, wonder])
  const results = useMemo(
    () => matching.filter((row) => row.year >= start && row.year <= end),
    [matching, start, end],
  )
  const suggestions = !query
    ? wonder.searchSuggestions.slice(0, 10)
    : wonder.searchSuggestions.filter((word) => word.startsWith(query.toLowerCase())).sort()
  function submit(value: string) {
    textInput.current?.setText(value)
    textInput.current?.blur()
    setQuery(value)
    setSuggest(false)
  }
  function toggle() {
    museumPreferences.set('searchPanelOpen', !expanded)
    setExpanded(!expanded)
    setSuggest(false)
    textInput.current?.blur()
  }
  return (
    <View layout={{ flex: 1 }} style={{ background: palette.dark }}>
      <View style={{ background: palette.black }}>
        <Header title={s.artifactsSearchTitleBrowse} subtitle={wonder.title} back={back} />
        <View
          layout={{
            marginHorizontal: 12,
            flexDirection: 'row',
            alignItems: 'center',
            height: 48,
            paddingHorizontal: 8,
          }}
          style={{ background: palette.paper, cornerRadius: 8 }}
        >
          <IconButton
            icon="icon-search"
            size={30}
            background="transparent"
            tint={palette.body}
            onPress={() => {
              if (suggest) submit(query)
              else {
                textInput.current?.focus()
                setSuggest(true)
              }
            }}
          />
          <TextInput
            ref={textInput}
            placeholder={s.searchInputHintSearch}
            layout={{ flex: 1, height: 46 }}
            onTextChanged={(change) => {
              setQuery(change.text)
              setSuggest(true)
            }}
            onSelectionChanged={() => {
              if (textInput.current?.isFocused) setSuggest(true)
            }}
          />
          {query !== '' && <IconButton size={25} icon="icon-close" onPress={() => submit('')} />}
        </View>
        <Box onPress={toggle} layout={{ paddingVertical: 12 }}>
          <Label size={14} center color={palette.accent}>
            {matching.length
              ? t(locale, 'artifactsSearchLabelFound', {
                  numFound: matching.length,
                  numResults: results.length,
                }) + s.artifactsSearchSemanticTimeframe
              : s.artifactsSearchLabelNotFound}
          </Label>
        </Box>
      </View>
      {suggest && suggestions.length > 0 && (
        <Scroll
          layout={{ flex: 0, height: Math.min(164, (suggestions.length + 1) * 34) }}
          content={{ paddingHorizontal: 18, paddingVertical: 6 }}
        >
          <Label size={12} font={fonts.bold} color={palette.accent}>
            {s.searchInputTitleSuggestions.toUpperCase()}
          </Label>
          {suggestions.map((word) => (
            <Box
              key={word}
              onPress={() => submit(word)}
              layout={{ minHeight: 34, justifyContent: 'center' }}
            >
              <Label>{word}</Label>
            </Box>
          ))}
        </Scroll>
      )}
      {locale === 'zh' && !dismissed && (
        <Box
          onPress={() => {
            museumPreferences.set('searchLanguageNoticeDismissed', true)
            setDismissed(true)
          }}
          layout={{ padding: 10 }}
        >
          <Label size={13}>{s.resultsPopupEnglishContent + '  ×'}</Label>
        </Box>
      )}
      {results.length > 0 ? (
        <Results results={results} width={width} open={open} />
      ) : (
        <Box
          onPress={matching.length ? toggle : () => textInput.current?.focus()}
          layout={{ flex: 1, ...center }}
        >
          <Image image={art['adjust-search']} resizeMode="contain" layout={{ width: 50, height: 50 }} />
          <Label center color={palette.muted}>
            {s.artifactsSearchLabelAdjust +
              ' ' +
              (matching.length ? s.artifactsSearchLabelTimeframe : s.artifactsSearchLabelSearch)}
          </Label>
        </Box>
      )}
      <DateRange
        wonder={wonder}
        rows={matching}
        start={start}
        end={end}
        setStart={setStart}
        setEnd={setEnd}
        width={width}
        locale={locale}
        expanded={expanded}
        toggle={toggle}
      />
    </View>
  )
}

function Detail({ artifactId = '', locale, back }: MuseumProps) {
  const [record, setRecord] = useState<MuseumRecord | undefined | null>()
  const { width, height } = useSize()
  const s = strings[locale]
  useEffect(() => {
    let active = true
    getRecord(artifactId).then(
      (data) => {
        if (active) setRecord(data)
      },
      () => {
        if (active) setRecord(null)
      },
    )
    return () => {
      active = false
    }
  }, [artifactId])
  const landscape = width > height
  const info = record && (
    <View layout={{ paddingHorizontal: 28, paddingVertical: 42, gap: 8 }}>
      {record.culture && (
        <Entrance delay={150} duration={0.6}>
          <Label center font={fonts.title} color={palette.accent}>
            {record.culture.toUpperCase()}
          </Label>
        </Entrance>
      )}
      <Entrance delay={250} duration={0.6}>
        <Label center font={fonts.display} size={32}>
          {record.title}
        </Label>
      </Entrance>
      <Entrance
        delay={500}
        duration={0.6}
        layout={{ flexDirection: 'row', alignItems: 'center', marginVertical: 22, gap: 12 }}
      >
        <View layout={{ height: 1, flex: 1 }} style={{ background: palette.caption }} />
        <Image image={art['compass-simple']} resizeMode="contain" layout={{ width: 28, height: 28 }} />
        <View layout={{ height: 1, flex: 1 }} style={{ background: palette.caption }} />
      </Entrance>
      {[
        [s.artifactDetailsLabelDate, record.objectDate],
        [s.artifactDetailsLabelPeriod, record.period],
        [s.artifactDetailsLabelGeography, record.country],
        [s.artifactDetailsLabelMedium, record.medium],
        [s.artifactDetailsLabelDimension, record.dimensions],
        [s.artifactDetailsLabelClassification, record.classification],
      ].map(([label, value], index) => (
        <Entrance
          key={label}
          delay={600 + 100 * index}
          fromX={width * 0.15}
          duration={0.6}
          layout={{ gap: 3, marginBottom: 10 }}
        >
          <Label size={13} color={palette.muted} font={fonts.title}>
            {label!.toUpperCase()}
          </Label>
          <Label>{value || '--'}</Label>
        </Entrance>
      ))}
      <Entrance delay={1500} fromX={width * 0.15}>
        <Label center size={12} color={palette.muted}>
          {s.homeMenuAboutMet}
        </Label>
      </Entrance>
    </View>
  )
  function showImage() {
    if (!record) return
    const url = [record.primaryImage, record.primaryImageSmall].find((value) =>
      value?.startsWith('https://'),
    )
    media.showPhoto(url || artifactImageUrl(artifactId))
  }
  const image = (
    <Box
      accessibilityLabel={s.artifactDetailsSemanticThumbnail}
      onPress={showImage}
      layout={landscape ? { flex: 1 } : { height: height * 0.5 }}
      style={{ background: palette.black }}
    >
      <MuseumImage id={artifactId} size="medium" mode="contain" />
    </Box>
  )
  return (
    <View layout={{ flex: 1 }} style={{ background: palette.dark }}>
      {record ? (
        landscape ? (
          <View layout={{ flexDirection: 'row', flex: 1 }}>
            {image}
            <Scroll layout={{ flex: 1 }}>{info}</Scroll>
          </View>
        ) : (
          <Scroll>
            {image}
            {info}
          </Scroll>
        )
      ) : (
        <View layout={{ flex: 1, ...center, paddingHorizontal: 42 }}>
          {record === null ? (
            <Label center>{t(locale, 'artifactDetailsErrorNotFound', { artifactId })}</Label>
          ) : (
            <Image image={art['compass-full']} resizeMode="contain" layout={{ width: 56, height: 56 }} />
          )}
        </View>
      )}
      <View layout={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <Header back={back} />
      </View>
    </View>
  )
}

function Collection({ locale, states, open, mark, back, reset, artifactId }: MuseumProps) {
  const wonders = getWonders(locale)
  const { width, height } = useSize()
  const insets = useSafeAreaInsets()
  const horizontal = width > height
  const s = strings[locale]
  const [confirm, setConfirm] = useState(false)
  const [anchor, setAnchor] = useState(collectibles.find((c) => c.artifactId === artifactId)?.wonder)
  const [anchorVersion, setAnchorVersion] = useState(0)
  const discovered = collectibles.filter((c) => states[c.artifactId] === 1)
  const count = collectibles.filter((c) => Number(states[c.artifactId]) > 0).length
  const total = collectibles.length
  const percent = Math.round((count * 100) / total)
  const source = useMemo(() => {
    const ds = createListDataSource<{ wonder: Wonder; reset: null }>()
    ds.replaceData([
      ...wonders.map((w) => ({
        type: 'wonder' as const,
        key: w.id,
        data: w,
        ...(horizontal ? { width: 530 } : { height: 280 }),
      })),
      { type: 'reset', key: 'reset', data: null, ...(horizontal ? { width: 200 } : { height: 76 }) },
    ])
    return ds
  }, [wonders, horizontal])
  const firstNew = wonders.find((w) => discovered.some((c) => c.wonder === w.id))
  return (
    <View layout={{ flex: 1 }} style={{ background: palette.dark }}>
      <Header title={s.collectionTitleCollection} back={back} />
      {discovered.length > 0 && (
        <Box
          onPress={() => {
            setAnchor(firstNew?.id)
            setAnchorVersion((v) => v + 1)
          }}
          layout={{ padding: 9, ...center }}
          style={{ background: palette.black }}
        >
          <Label color={palette.accent}>
            {t(locale, 'newlyDiscoveredLabelNew', {
              count: discovered.length,
              suffix: discovered.length === 1 ? '' : 's',
            })}
          </Label>
        </Box>
      )}
      <List
        key={anchorVersion}
        dataSource={source}
        horizontal={horizontal}
        anchorItem={anchor ? { type: 'wonder', key: anchor, alignment: 0.15 } : undefined}
        renderers={{
          wonder: ({ item: { data } }) => (
            <View
              layout={{
                height: horizontal ? Math.max(115, height - insets.top - insets.bottom - 160) : 280,
                paddingHorizontal: 25,
                paddingVertical: 18,
                gap: 16,
              }}
            >
              <Label center font={fonts.title} size={17}>
                {data.title.toUpperCase()}
              </Label>
              <View layout={{ flexDirection: 'row', flex: 1, gap: 12 }}>
                {collectibles
                  .filter((c) => c.wonder === data.id)
                  .map((c) => {
                    const state = states[c.artifactId] ?? 0
                    return (
                      <Box
                        key={c.artifactId}
                        accessibilityLabel={c.title}
                        onPress={
                          state
                            ? () => {
                                mark(c.artifactId, 2)
                                open('artifact', c.artifactId)
                              }
                            : undefined
                        }
                        layout={{
                          flex: 1,
                          borderWidth: state === 1 ? 3 : 0,
                          overflow: 'hidden',
                          ...center,
                        }}
                        style={{ background: palette.black, borderColor: palette.accent }}
                      >
                        {state ? (
                          <MuseumImage id={c.artifactId} />
                        ) : (
                          <Image
                            image={art[c.iconName]}
                            resizeMode="contain"
                            style={{ opacity: 0.2 }}
                            layout={{ width: '66%', height: '66%' }}
                          />
                        )}
                      </Box>
                    )
                  })}
              </View>
            </View>
          ),
          reset: () => (
            <Box
              layout={{ paddingHorizontal: 24, paddingVertical: 12 }}
              style={{ opacity: count ? 1 : 0.3 }}
            >
              <Button
                onPress={() => {
                  if (count) setConfirm(true)
                }}
              >
                {s.collectionButtonReset}
              </Button>
            </Box>
          ),
        }}
      />
      <View
        layout={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: Math.max(insets.bottom, 14),
          gap: 10,
        }}
      >
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label color={palette.accent}>
            {t(locale, 'collectionLabelDiscovered', { percentage: percent })}
          </Label>
          <Label>{t(locale, 'collectionLabelCount', { count, total })}</Label>
        </View>
        <View
          layout={{ height: 6, overflow: 'hidden' }}
          style={{ background: palette.caption, cornerRadius: 3 }}
        >
          <View layout={{ width: `${percent}%`, height: 6 }} style={{ background: palette.accent }} />
        </View>
      </View>
      {confirm && (
        <View
          layout={{ ...fill, ...center, paddingHorizontal: 30 }}
          style={{ background: 'rgba(30,27,24,0.84)' }}
        >
          <View
            layout={{ width: '100%', padding: 26, gap: 24 }}
            style={{ background: palette.dark, cornerRadius: 12 }}
          >
            <Label center>{s.collectionPopupResetConfirm}</Label>
            <View layout={{ flexDirection: 'row', gap: 12, ...center }}>
              <Button onPress={() => setConfirm(false)}>{s.appModalsButtonCancel}</Button>
              <Button
                onPress={() => {
                  reset()
                  setConfirm(false)
                }}
              >
                {s.appModalsButtonOk}
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}

function Found({ artifactId, locale, states, mark, open, back }: MuseumProps) {
  const item = collectibles.find((c) => c.artifactId === artifactId)
  const { width, height } = useSize()
  const [reducedMotion] = useState(prefersReducedMotion)
  const [elapsed, setElapsed] = useState(reducedMotion ? 2150 : 0)
  const [aspect, setAspect] = useState(1)
  const sparks = useMemo(
    () =>
      Array.from({ length: 40 }, () => ({
        angle: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random(),
        delay: Math.random() * 300,
      })),
    [],
  )
  const s = strings[locale]
  useEffect(() => {
    if (item && !states[item.artifactId]) mark(item.artifactId, 1)
  }, [item, states, mark])
  useEffect(() => {
    if (reducedMotion) return
    const start = Date.now()
    const timer = setInterval(() => {
      const ms = Math.min(2150, Date.now() - start)
      setElapsed(ms)
      if (ms >= 2150) clearInterval(timer)
    }, 32)
    return () => clearInterval(timer)
  }, [reducedMotion])
  if (!item)
    return (
      <View layout={{ flex: 1 }}>
        <Header back={back} />
      </View>
    )
  const culture = getWonders(locale).find((w) => w.id === item.wonder)?.artifactCulture || ''
  const availableHeight = height * 0.35
  const imageWidth = Math.min(width * 0.76, 420, (availableHeight - 8) * aspect)
  const short = height < 550
  const progress = Math.min(1, elapsed / 1050)
  const reveal = Math.min(1, Math.max(0, (elapsed - 1050) / 340))
  return (
    <View layout={{ flex: 1 }} style={{ background: palette.dark }}>
      {elapsed >= 1050 && elapsed < 2150 && (
        <View layout={fill} isUserInteractionEnabled={false}>
          {sparks.map(({ angle, speed, delay }, i) => {
            const age = (elapsed - 1050 - delay) / 800
            if (age < 0 || age >= 1) return null
            const distance = Math.min(width, height) * (0.23 + age * 0.7 * speed)
            const frame = Math.min(12, Math.floor(age * 13))
            return (
              <View
                key={i}
                layout={{
                  position: 'absolute',
                  left: width / 2 + Math.cos(angle) * distance,
                  top: height / 2 + Math.sin(angle) * distance,
                  width: 15,
                  height: 17,
                  overflow: 'hidden',
                }}
                style={{ opacity: 1 - age }}
              >
                <Image
                  image={art['particle-21x23']}
                  resizeMode="stretch"
                  layout={{ position: 'absolute', left: -15 * frame, width: 195, height: 17 }}
                  style={{ tintColor: palette.accent }}
                />
              </View>
            )
          })}
        </View>
      )}
      {progress < 1 ? (
        <View layout={{ flex: 1, ...center }}>
          <Image
            image={art[item.iconName]}
            resizeMode="contain"
            layout={{ width: width * (0.3 + progress), height: height * (0.3 + progress) }}
            style={{ opacity: 1 - progress }}
          />
        </View>
      ) : (
        <View
          layout={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'space-evenly',
            paddingHorizontal: 24,
            paddingVertical: short ? 10 : 55,
          }}
          style={{ opacity: reveal }}
        >
          <View layout={{ height: availableHeight, ...center }}>
            <View
              layout={{ width: imageWidth + 8, height: imageWidth / aspect + 8, padding: 4 }}
              style={{
                background: palette.paper,
                scale: 0.3 + 0.7 * reveal,
                boxShadow: [{ offsetX: 0, offsetY: 5, blurRadius: 30, color: palette.accent }],
              }}
            >
              <MuseumImage id={item.artifactId} mode="contain" layout={{ flex: 1 }} onAspect={setAspect} />
            </View>
          </View>
          <View layout={{ alignItems: 'center', gap: 8 }}>
            <Entrance
              duration={0.6}
              fromScale={0.3}
              layout={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <Image image={art['ribbon-end']} resizeMode="stretch" layout={{ width: 22, height: 28 }} />
              <View
                layout={{ paddingVertical: 6, paddingHorizontal: 12 }}
                style={{ background: palette.accent }}
              >
                <Label font={fonts.title} color={palette.black} size={13}>
                  {s.collectibleFoundTitleArtifactDiscovered.toUpperCase()}
                </Label>
              </View>
              <Image
                image={art['ribbon-end']}
                resizeMode="stretch"
                layout={{ width: 22, height: 28 }}
                style={{ scaleX: -1 }}
              />
            </Entrance>
            <Entrance duration={0.6} delay={450}>
              <Label center size={short ? 24 : 32} font={fonts.display}>
                {item.title}
              </Label>
            </Entrance>
            <Entrance duration={0.6} delay={600}>
              <Label center size={14} font={fonts.title} color={palette.accent}>
                {culture.toUpperCase()}
              </Label>
            </Entrance>
          </View>
          <Entrance duration={0.6} delay={600} fromY={50}>
            <Button onPress={() => open('collection', item.artifactId)}>
              {s.collectibleFoundButtonViewCollection.toUpperCase()}
            </Button>
          </Entrance>
        </View>
      )}
      <View layout={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <Header back={back} />
      </View>
    </View>
  )
}

export function Museum(props: MuseumProps) {
  switch (props.page) {
    case 'artifacts':
      return <Carousel key={props.wonder.id} {...props} />
    case 'search':
      return <Search key={props.wonder.id} {...props} />
    case 'artifact':
      return <Detail key={props.artifactId} {...props} />
    case 'collection':
      return <Collection {...props} />
    case 'found':
      return <Found key={props.artifactId} {...props} />
  }
}
