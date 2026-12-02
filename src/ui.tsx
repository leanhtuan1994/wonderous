import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  GestureRecognizerState,
  Image,
  PanGestureRecognizer,
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  Text,
  useRootContext,
  View,
  type FontAsset,
  type ViewProps,
} from 'nitro-ui-renderer'
import { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { wrapPage } from './paging'
import { art } from './assets'
import { AccessibilityLocale, useButtonAccessibility } from './accessibility'
import { strings, t } from './data'
import body from './assets/fonts/Raleway-Regular.ttf'
import bold from './assets/fonts/Raleway-Bold.ttf'
import display from './assets/fonts/YesevaOne-Regular.ttf'
import title from './assets/fonts/TenorSans-Regular.ttf'
import quote from './assets/fonts/CinzelDecorative-Regular.ttf'
import mono from './assets/fonts/B612Mono-Regular.ttf'
import chineseQuote from './assets/fonts/MaShanZheng-Editorial.ttf'

export const fonts = { body, bold, display, title, quote, mono }
export const palette = {
  black: '#1e1b18',
  paper: '#f8ece5',
  accent: '#e4935d',
  body: '#514f4d',
  caption: '#7d7873',
  dark: '#272625',
  muted: '#beaba1',
}
export const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const
export const center = { justifyContent: 'center', alignItems: 'center' } as const
export type Layout = ViewProps['layout']

export function useSize() {
  const root = useRootContext()
  const [size, setSize] = useState(() => root.view.getFrame())
  useEffect(() => {
    const update = (s: { width: number; height: number }) => setSize((prev) => ({ ...prev, ...s }))
    const sub = root.addOnSizeChangedListener(update)
    update(root.view.getFrame())
    return () => sub.remove()
  }, [root])
  return size
}

function useTap(action?: () => void) {
  const fn = useRef(action)
  fn.current = action
  return useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => fn.current?.()
    return [tap]
  }, [])
}

export function useSwipe(
  end: (x: number, y: number, velocityY: number) => void,
  change?: (x: number, y: number) => void,
  cancel?: () => void,
) {
  const handlers = useRef({ end, change, cancel })
  handlers.current = { end, change, cancel }
  return useMemo(() => {
    const gesture = new PanGestureRecognizer()
    gesture.onPan = (pan, view) => {
      const { x, y } = pan.translation(view)
      if (pan.state === GestureRecognizerState.Ended) handlers.current.end(x, y, pan.velocity(view).y)
      else if (
        pan.state === GestureRecognizerState.Cancelled ||
        pan.state === GestureRecognizerState.Failed
      ) {
        if (handlers.current.cancel) handlers.current.cancel()
        else handlers.current.change?.(0, 0)
      } else handlers.current.change?.(x, y)
    }
    return [gesture]
  }, [])
}

type AccessibleControl = { accessibilityLabel?: string; accessibilitySelected?: boolean }

export function Box({
  children,
  onPress,
  accessibilityLabel,
  accessibilitySelected = false,
  ...props
}: ViewProps & AccessibleControl & { onPress?: () => void }) {
  const tap = useTap(onPress)
  const ref = useButtonAccessibility(accessibilityLabel, accessibilitySelected, onPress)
  return (
    <View {...props} ref={ref} gestureRecognizers={onPress ? tap : props.gestureRecognizers}>
      {children}
    </View>
  )
}

export function Label({
  children,
  size = 16,
  color = palette.paper,
  font = fonts.body,
  center: aligned = false,
  layout,
  lineHeight,
}: {
  children: string
  size?: number
  color?: string
  font?: FontAsset
  center?: boolean
  layout?: Layout
  lineHeight?: number
}) {
  const locale = useContext(AccessibilityLocale)
  return (
    <Text
      font={locale === 'zh' && font === fonts.quote ? chineseQuote : font}
      fontSize={size}
      color={color}
      textAlign={aligned ? 'center' : 'start'}
      layout={layout}
      lineHeight={lineHeight}
    >
      {children}
    </Text>
  )
}

export function IconButton({
  icon,
  onPress,
  size = 44,
  background = 'rgba(30,27,24,0.75)',
  tint = palette.paper,
  layout,
  accessibilityLabel,
  accessibilitySelected,
}: AccessibleControl & {
  icon: keyof typeof art
  onPress: () => void
  size?: number
  background?: string
  tint?: string
  layout?: Layout
}) {
  const locale = useContext(AccessibilityLocale)
  const s = strings[locale]
  const labels: Partial<Record<keyof typeof art, string>> = {
    'icon-menu': s.homeSemanticOpenMain,
    'icon-prev': s.circleButtonsSemanticBack,
    'icon-north': s.circleButtonsSemanticBack,
    'icon-close': s.circleButtonsSemanticClose,
    'icon-close-large': s.circleButtonsSemanticClose,
    'icon-next-large': s.introSemanticEnterApp,
    'icon-timeline': s.homeMenuButtonExplore,
    'icon-search': locale === 'zh' ? '搜索' : 'Search',
    'icon-zoom-in': locale === 'zh' ? '放大' : 'Zoom in',
    'icon-zoom-out': locale === 'zh' ? '缩小' : 'Zoom out',
  }
  return (
    <Box
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? labels[icon]}
      accessibilitySelected={accessibilitySelected}
      layout={{ width: size, height: size, ...center, ...layout }}
      style={{ background, cornerRadius: size / 2 }}
    >
      <Image
        image={art[icon]}
        resizeMode="contain"
        style={{ tintColor: tint }}
        layout={{ width: size * 0.5, height: size * 0.5 }}
      />
    </Box>
  )
}

export function Button({ children, onPress }: { children: string; onPress: () => void }) {
  return (
    <Box
      onPress={onPress}
      accessibilityLabel={children}
      layout={{ minHeight: 44, paddingHorizontal: 18, paddingVertical: 8, ...center }}
      style={{ background: palette.dark, cornerRadius: 28 }}
    >
      <Label font={fonts.bold} size={14} center>
        {children}
      </Label>
    </Box>
  )
}

export function Scroll({
  children,
  layout,
  content,
}: {
  children: ReactNode
  layout?: Layout
  content?: Layout
}) {
  return (
    <ScrollView layout={layout} contentInsetAdjustmentBehavior="never">
      <ScrollViewContent layout={{ width: '100%', ...content }}>{children}</ScrollViewContent>
    </ScrollView>
  )
}

export function RemoteImage({
  url,
  layout,
  mode = 'cover',
}: {
  url: string
  layout?: Layout
  mode?: 'contain' | 'cover' | 'stretch' | 'center'
}) {
  const loader = useMemo(
    () =>
      new ImageLoader(async () => {
        const response = await fetch(url)
        if (!response.ok) throw new Error('Image HTTP ' + response.status)
        return response.arrayBuffer()
      }),
    [url],
  )
  return <Image image={loader} recyclingKey={url} resizeMode={mode} layout={layout} />
}

export function Dots({
  count,
  index,
  select,
  size = 6,
  pageTitle,
  progress = index,
}: {
  count: number
  index: number
  select?: (i: number) => void
  size?: number
  pageTitle?: string
  progress?: number
}) {
  const locale = useContext(AccessibilityLocale)
  return (
    <View layout={{ flexDirection: 'row', ...center }}>
      {Array.from({ length: count }, (_, i) => (
        <Box
          key={i}
          onPress={select ? () => select(i) : undefined}
          accessibilitySelected={i === index}
          accessibilityLabel={t(locale, 'appPageSemanticSwipe', {
            pageTitle: pageTitle ?? strings[locale].appPageDefaultTitlePage,
            current: i + 1,
            total: count,
          })}
          layout={{ height: 36, paddingHorizontal: 4, ...center }}
        >
          <View
            layout={{
              height: size,
              width:
                size *
                (1 + Math.max(0, 1 - Math.abs(wrapPage(progress - i + count / 2, count) - count / 2))),
            }}
            style={{ background: palette.paper, cornerRadius: size }}
          />
        </Box>
      ))}
    </View>
  )
}
