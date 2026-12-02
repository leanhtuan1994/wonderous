import { useState } from 'react'
import { View } from 'nitro-ui-renderer'
import { collectibles, photoUrl, strings, t, type Locale, type Wonder } from './data'
import { media, Relic } from './editorial'
import { Box, center, fill, RemoteImage, useSize, useSwipe } from './ui'

const gridSize = 5
const imageCount = gridSize ** 2

export function Gallery({
  wonder,
  states,
  discover,
  locale,
}: {
  locale: Locale
  wonder: Wonder
  states: Record<string, number>
  discover: (id: string) => void
}) {
  const [index, select] = useState(Math.round(imageCount / 2)),
    { width, height } = useSize()
  const w = width * (width > height ? 0.5 : 0.66),
    h = height * (width > height ? 0.66 : 0.5)
  const row = Math.floor(index / gridSize),
    col = index % gridSize
  const swipe = useSwipe((x, y) => {
    if (Math.max(Math.abs(x), Math.abs(y)) < 30) return
    const dx = Math.abs(x) > Math.abs(y) * 0.48 ? (x < 0 ? 1 : -1) : 0
    const dy = Math.abs(y) > Math.abs(x) * 0.48 ? (y < 0 ? 1 : -1) : 0
    select(
      Math.max(0, Math.min(gridSize - 1, row + dy)) * gridSize +
        Math.max(0, Math.min(gridSize - 1, col + dx)),
    )
  })
  const slot = {
    chichenItza: 0,
    petra: 0,
    colosseum: gridSize - 1,
    pyramidsGiza: gridSize - 1,
    christRedeemer: imageCount - 1,
    machuPicchu: imageCount - 1,
    greatWall: imageCount - gridSize,
    tajMahal: imageCount - gridSize,
  }[wonder.id]
  const relic = collectibles.filter((c) => c.wonder === wonder.id)[1]!
  const photos = Array.from(
    { length: imageCount },
    (_, i) => wonder.photos[i % wonder.photos.length]!,
  )
  return (
    <View
      layout={{ flex: 1, overflow: 'hidden' }}
      style={{ background: '#11100f' }}
      gestureRecognizers={swipe}
    >
      {photos.map((id, i) => {
        const dx = (i % gridSize) - col,
          dy = Math.floor(i / gridSize) - row
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return null
        const isSelected = i === index
        const hidden = i === slot && !states[relic.artifactId]
        return (
          <Box
            key={i}
            accessibilitySelected={isSelected}
            accessibilityLabel={
              hidden
                ? strings[locale].photoGallerySemanticCollectible
                : t(
                    locale,
                    isSelected ? 'photoGallerySemanticFullscreen' : 'photoGallerySemanticFocus',
                    { photoIndex: i + 1, photoTotal: imageCount },
                  )
            }
            onPress={() => {
              if (!isSelected) select(i)
              else if (hidden) discover(relic.artifactId)
              else
                media.showGallery(
                  photos.map((photo) => photoUrl(photo, 2400)),
                  i,
                  select,
                )
            }}
            layout={{
              position: 'absolute',
              width: w,
              height: h,
              left: (width - w) / 2 + dx * (w + 24),
              top: (height - h) / 2 + dy * (h + 24),
              ...center,
              overflow: 'hidden',
            }}
            style={{ cornerRadius: 6, opacity: isSelected ? 1 : 0.32 }}
          >
            {hidden ? (
              <Relic wonder={wonder} index={1} states={states} discover={discover} />
            ) : (
              <RemoteImage url={photoUrl(id, 1600)} layout={fill} />
            )}
          </Box>
        )
      })}
    </View>
  )
}
