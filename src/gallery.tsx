import { useLayoutEffect, useRef, useState } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'
import { collectibles, photoUrl, strings, t, type Locale, type Wonder } from './data'
import { media, Relic } from './editorial'
import { Box, center, fill, RemoteImage, useSize, useSwipe } from './ui'

const gridSize = 5
const imageCount = gridSize ** 2

function GalleryPhoto({ url, focused }: { url: string; focused: boolean }) {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    const view = ref.current
    if (!view) return
    const animation = view.animate(0.6, AnimationCurve.EaseOut, () =>
      view.setScale(focused ? 1.15 : 1, focused ? 1.15 : 1, 1),
    )
    animation.startAnimation()
    return () => animation.stopAnimation(true)
  }, [focused])
  return (
    <View ref={ref} layout={fill}>
      <RemoteImage url={url} layout={fill} />
    </View>
  )
}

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
  const grid = useRef<ViewRef>(null)
  const lastIndex = useRef(index)
  const skipAnimation = useRef(false)
  const shades = useRef<(ViewRef | null)[]>([])
  useLayoutEffect(() => {
    const previous = lastIndex.current
    lastIndex.current = index
    const dx = col - (previous % gridSize),
      dy = row - Math.floor(previous / gridSize)
    if (skipAnimation.current || (!dx && !dy)) {
      skipAnimation.current = false
      return
    }
    const host = grid.current
    if (!host) return
    host.setTranslation(dx * (w + 24), dy * (h + 24), 0)
    const move = host.animate(0.24, AnimationCurve.EaseOut, () => host.setTranslation(0, 0, 0))
    move.startAnimation()
    const shift = [
      [Math.abs(dx) * w * 0.125, 0],
      [-Math.abs(dx) * w * 0.125, 0],
      [0, Math.abs(dy) * h * 0.125],
      [0, -Math.abs(dy) * h * 0.125],
    ] as const
    const animateShade = (closed: boolean) =>
      shades.current.map((shade, i) => {
        if (!shade) return
        const [x, y] = shift[i]!
        const animation = shade.animate(0.12, AnimationCurve.EaseOut, () =>
          shade.setTranslation(closed ? x : 0, closed ? y : 0, 0),
        )
        animation.startAnimation()
        return animation
      })
    let animations = animateShade(true)
    const timer = setTimeout(() => {
      animations = animateShade(false)
    }, 120)
    return () => {
      clearTimeout(timer)
      move.stopAnimation(true)
      animations.forEach((a) => a?.stopAnimation(true))
      host.setTranslation(0, 0, 0)
      shades.current.forEach((shade) => shade?.setTranslation(0, 0, 0))
    }
  }, [index, w, h, row, col])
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
  const photos = Array.from({ length: imageCount }, (_, i) => wonder.photos[i % wonder.photos.length]!)
  return (
    <View
      layout={{ flex: 1, overflow: 'hidden' }}
      style={{ background: '#11100f' }}
      gestureRecognizers={swipe}
    >
      <View ref={grid} layout={fill}>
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
                    (next) => {
                      skipAnimation.current = next !== index
                      select(next)
                    },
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
              style={{ cornerRadius: 8 }}
            >
              {hidden ? (
                <Relic wonder={wonder} index={1} states={states} discover={discover} />
              ) : (
                <GalleryPhoto url={photoUrl(id, 1600)} focused={isSelected} />
              )}
              {isSelected && !hidden && (
                <View
                  isUserInteractionEnabled={false}
                  layout={{ ...fill, borderWidth: 1 }}
                  style={{ cornerRadius: 8, borderColor: '#e4935d' }}
                />
              )}
            </Box>
          )
        })}
      </View>
      {[
        { left: (width - w) / 2 - width, top: 0, width, height },
        { left: (width + w) / 2, top: 0, width, height },
        { left: (width - w) / 2, top: (height - h) / 2 - height, width: w, height },
        { left: (width - w) / 2, top: (height + h) / 2, width: w, height },
      ].map((frame, i) => (
        <View
          key={i}
          ref={(v) => {
            shades.current[i] = v
          }}
          layout={{ position: 'absolute', ...frame }}
          isUserInteractionEnabled={false}
          style={{ background: 'rgba(0,0,0,0.7)' }}
        />
      ))}
    </View>
  )
}
