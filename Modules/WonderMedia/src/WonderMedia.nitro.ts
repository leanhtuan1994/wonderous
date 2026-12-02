import { Android, iOS, type HybridObject } from 'nitro-core'

import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/WonderMedia'

@iOS({ language: 'swift', implementation: { className: 'HybridWonderMedia' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridWonderMedia' } })
export declare class WonderMedia extends HybridObject {
  public constructor()
  onLink: ((url: string) => void) | undefined
  takePendingLink(): string
  showPhoto(url: string): void
  showGallery(urls: string[], index: number, onClose: (index: number) => void): void
  setMapPreview(view: View, latitude: number, longitude: number, language: string, enabled: boolean): void
  showMap(latitude: number, longitude: number, title: string): void
  showVideo(id: string): void
  updateCollection(count: number, id: string, title: string, date: string): void
  preferredLanguage(): string
}
