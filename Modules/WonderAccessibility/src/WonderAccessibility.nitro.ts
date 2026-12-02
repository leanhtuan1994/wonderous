import { Android, iOS, type HybridObject } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/WonderAccessibility'

@iOS({ language: 'swift', implementation: { className: 'HybridWonderAccessibility' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridWonderAccessibility' } })
export declare class WonderAccessibility extends HybridObject {
  public constructor()
  prefersReducedMotion(): boolean
  setButton(view: View, label: string, selected: boolean, activate: (() => void) | undefined): void
  setPinch(view: View, listener: ((scale: number, centerY: number, finished: boolean) => void) | undefined): void
}
