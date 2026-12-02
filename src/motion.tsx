import { createContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { prefersReducedMotion } from './accessibility'
import { dragPage, releasePage, wrapPage } from './paging'
import { AnimationCurve, View, type ViewProps, type ViewRef } from 'nitro-ui-renderer'

export const VisibleTab = createContext(true)

/** A finite animation that a new gesture can interrupt at the displayed value. */
export function useMotionValue(initial: number) {
  const [value, setValue] = useState(initial)
  const current = useRef(initial)
  const frame = useRef<number | undefined>(undefined)
  function stop() {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    frame.current = undefined
  }
  useLayoutEffect(() => stop, [])
  function write(next: number) {
    current.current = next
    setValue(next)
  }
  function jump(next: number) {
    stop()
    write(next)
  }
  function settle(to: number, ms: number, done?: () => void) {
    stop()
    const from = current.current
    if (from === to || ms <= 0 || prefersReducedMotion()) {
      write(to)
      done?.()
      return
    }
    const start = Date.now()
    function tick() {
      const t = Math.min(1, (Date.now() - start) / ms)
      if (t >= 1) {
        frame.current = undefined
        write(to)
        done?.()
      } else {
        write(to + (from - to) * (1 - t) ** 3)
        frame.current = requestAnimationFrame(tick)
      }
    }
    tick()
  }
  return { value, current, jump, settle }
}

/** Keep both pages mounted until the page has reached its snap point. */
export function usePager(initial: number, width: number, count: number, loop = false) {
  const motion = useMotionValue(initial)
  const origin = useRef<number | null>(null)
  const bound = (n: number) => (loop ? n : Math.min(count - 1, Math.max(0, n)))
  function drag(dx: number) {
    origin.current ??= motion.current.current
    motion.jump(bound(dragPage(origin.current, dx, width)))
  }
  function go(page: number, done?: (page: number) => void) {
    origin.current = null
    const target = bound(page)
    motion.settle(target, 300, () => done?.(wrapPage(target, count)))
  }
  function release(dx: number, done?: (page: number) => void) {
    const start = origin.current ?? motion.current.current
    const target = releasePage(start, motion.current.current, dx)
    go(target, done)
  }
  function jump(page: number) {
    origin.current = null
    motion.jump(bound(page))
  }
  const page = motion.value
  const floor = Math.floor(page)
  return {
    page,
    index: wrapPage(Math.round(page), count),
    visible: Number.isInteger(page) ? [floor] : [floor, floor + 1],
    drag,
    release,
    go,
    jump,
    cancel: (done?: (page: number) => void) => go(Math.round(origin.current ?? page), done),
  }
}

interface EntranceProps extends ViewProps {
  children: ReactNode
  fromX?: number
  fromY?: number
  fromScale?: number
  duration?: number
  delay?: number
}

export function Entrance({
  children,
  fromX = 0,
  fromY = 0,
  fromScale = 1,
  duration = 0.3,
  delay = 0,
  ...props
}: EntranceProps) {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    const view = ref.current
    if (!view || duration === 0 || prefersReducedMotion()) return
    view.opacity = 0
    view.setTranslation(fromX, fromY, 0)
    view.setScale(fromScale, fromScale, 1)
    const animation = view.animate(duration, AnimationCurve.EaseOut, () => {
      view.opacity = 1
      view.setTranslation(0, 0, 0)
      view.setScale(1, 1, 1)
    })
    const timer = delay ? setTimeout(() => animation.startAnimation(), delay) : undefined
    if (!delay) animation.startAnimation()
    return () => {
      clearTimeout(timer)
      animation.stopAnimation(true)
    }
  }, [fromX, fromY, fromScale, duration, delay])
  return (
    <View {...props} ref={ref}>
      {children}
    </View>
  )
}

/** Cross-fade mounted layers, starting at their intended initial opacity. */
export function Fade({ visible, duration, ...props }: ViewProps & { visible: boolean; duration: number }) {
  const ref = useRef<ViewRef>(null)
  const previous = useRef(visible)
  useLayoutEffect(() => {
    const view = ref.current
    if (!view) return
    const opacity = visible ? 1 : 0
    if (previous.current === visible || prefersReducedMotion()) {
      previous.current = visible
      view.opacity = opacity
      return
    }
    previous.current = visible
    const animation = view.animate(duration, AnimationCurve.EaseInOut, () => {
      view.opacity = opacity
    })
    animation.startAnimation()
    return () => animation.stopAnimation(true)
  }, [visible, duration])
  return <View {...props} ref={ref} />
}
