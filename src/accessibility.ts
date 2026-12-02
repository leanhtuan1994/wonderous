import { createContext, useCallback, useLayoutEffect, useRef } from 'react'
import { WonderAccessibility } from 'app-wonderaccessibility'
import type { ViewRef } from 'nitro-ui-renderer'
import type { Locale } from './data'

export const AccessibilityLocale = createContext<Locale>('en')
const native = new WonderAccessibility()

export const prefersReducedMotion = () => native.prefersReducedMotion()

export function useButtonAccessibility(
  label: string | undefined,
  selected: boolean,
  action?: () => void,
) {
  const view = useRef<ViewRef>(null)
  const latest = useRef(action)
  latest.current = action
  const activate = useCallback(() => latest.current?.(), [])
  const enabled = action !== undefined
  useLayoutEffect(() => {
    const host = view.current
    if (!host || !enabled) return
    native.setButton(host, label ?? '', selected, activate)
    return () => native.setButton(host, '', false, undefined)
  }, [enabled, label, selected, activate])
  return view
}

export type PinchListener = (scaleFromStart: number, centerY: number, finished: boolean) => void

/** Attach to a View around the pinchable content. centerY is in local logical points. */
export function usePinch(listener: PinchListener) {
  const latest = useRef(listener)
  latest.current = listener
  const host = useRef<ViewRef | null>(null)
  const handle = useCallback<PinchListener>(
    (scale, centerY, finished) => latest.current(scale, centerY, finished),
    [],
  )
  return useCallback(
    (view: ViewRef | null) => {
      if (host.current) native.setPinch(host.current, undefined)
      host.current = view
      if (view) native.setPinch(view, handle)
    },
    [handle],
  )
}
