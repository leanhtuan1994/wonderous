import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { AnimationCurve, Image, useRootContext, View, type ViewRef } from 'nitro-ui-renderer'
import type { ImageLoader } from 'nitro-ui-renderer/hybrids'
import { art, scenes } from './assets'
import roller1 from './assets/textures/roller-1.png'
import roller2 from './assets/textures/roller-2.png'
import type { Wonder, WonderId } from './data'

type Pair = readonly [number, number]
interface Piece {
  name: string
  ratio: number
  factor: number
  min?: number
  offset?: Pair
  fraction?: Pair
  anchor?: Pair
  enter?: Pair
  enterScale?: number
  drag?: number
  wideOffset?: number
  containerFraction?: number
  containerOrigin?: number
}
interface Scene {
  sky: string
  texture: ImageLoader
  tint: string
  opacity: number
  textureScale: number
  flipX?: boolean
  flipY?: boolean
  skyPiece: Piece
  monument: Piece[]
  foreground: Piece[]
}

const bottom: Pair = [0.5, 1]
const center: Pair = [0.5, 0.5]
const zero: Pair = [0, 0]

function skyPiece(
  name: string,
  ratio: number,
  factor: number,
  min: number,
  placement: Partial<Piece>,
): Piece {
  return { name, ratio, factor, min, enter: [0, 50], ...placement }
}

function foliage(
  name: string,
  ratio: number,
  factor: number,
  fraction: Pair,
  enter: Pair,
  enterScale: number,
  drag: number,
  wideOffset = 0,
  anchor = bottom,
): Piece {
  return { name, ratio, factor, anchor, fraction, enter, enterScale, drag, wideOffset }
}

// The heights and offsets belong to each piece of the original layered artwork.
// A short editorial header uses the full window height only for the sun's fixed offset.
function getScene(wonder: Wonder, short: boolean, windowHeight: number, width: number): Scene {
  const { fgColor, bgColor } = wonder
  switch (wonder.id) {
    case 'greatWall':
      return {
        sky: '#8eae76',
        texture: roller2,
        tint: '#688750',
        opacity: 1,
        textureScale: short ? 4 : 1.15,
        flipX: true,
        skyPiece: skyPiece('sun', 141 / 140, short ? 0.07 : 0.25, 120, {
          offset: short ? [-40, -0.06 * windowHeight] : [-65, -0.3 * windowHeight],
        }),
        monument: [
          {
            name: 'great-wall',
            ratio: 492 / 457,
            factor: short ? 0.45 : 0.65,
            min: 250,
            fraction: [0, short ? 0.15 : -0.15],
            drag: 0.05,
          },
        ],
        foreground: [
          foliage('foreground-left', 462 / 588, 0.85, [-0.4, 0.45], [-40, 60], 0.9, 0.25, -150),
          foliage('foreground-right', 505 / 621, 1, [0.4, 0.3], [20, 40], 0.95, 0.1, 150),
        ],
      }
    case 'petra':
      return {
        sky: fgColor,
        texture: roller1,
        tint: bgColor,
        opacity: 1,
        textureScale: short ? 4 : 1.15,
        flipX: true,
        skyPiece: skyPiece('moon', 112 / 111, 0.15, 50, {
          anchor: [0.5, 0],
          enter: [0, -150],
          fraction: [-0.7, 0],
        }),
        monument: [
          {
            name: 'petra',
            ratio: 768 / 538,
            factor: 0.65,
            min: 500,
            fraction: [0, short ? 0.025 : 0],
            containerFraction: short ? 1 : 0.8,
            drag: short ? -0.1 : -1,
          },
        ],
        foreground: [
          foliage('foreground-left', 498 / 816, 1, [-0.6, 0], [-80, 0], 1, 0.03, -130),
          foliage('foreground-right', 533 / 816, 1, [0.55, 0], [80, 0], 1, 0.12, 130),
        ],
      }
    case 'colosseum':
      return {
        sky: '#2eb0a7',
        texture: roller1,
        tint: '#ffffff',
        opacity: 0.75,
        textureScale: short ? 3 : 1,
        skyPiece: skyPiece('sun', 189 / 188, 0.25, 100, {
          offset: short ? [50, -0.07 * windowHeight] : [80, -0.28 * windowHeight],
        }),
        monument: [
          {
            name: 'colosseum',
            ratio: 584 / 394,
            factor: 0.6,
            min: 200,
            fraction: [0, short ? 0.1 : -0.1],
            drag: 0.15,
          },
        ],
        foreground: [
          foliage('foreground-left', 236 / 456, 0.65, [-0.5, 0.1], [-40, 60], 0.9, 0.05, -150),
          foliage('foreground-right', 265 / 473, 0.75, [0.5, 0.25], [20, 40], 0.95, 0.05, 150),
        ],
      }
    case 'chichenItza':
      return {
        sky: fgColor,
        texture: roller2,
        tint: '#dc762a',
        opacity: 0.5,
        textureScale: short ? 4 : 1.15,
        flipY: true,
        skyPiece: skyPiece('sun', 145 / 251, 0.4, 200, { fraction: [0.55, short ? 0.2 : -0.35] }),
        monument: [
          {
            name: 'chichen',
            ratio: 1117 / 295,
            factor: 0.4,
            min: 180,
            offset: [0, short ? 70 : -30],
            drag: -0.1,
          },
        ],
        foreground: [
          foliage('foreground-right', 285 / 271, 0.4, [0.5, -0.1], [20, 40], 0.95, 0.1, 250),
          foliage('foreground-left', 442 / 421, 0.65, [-0.4, 0.2], [-40, 60], 0.9, 0.25, -250),
          foliage('top-left', 385 / 410, 0.65, [-0.4, -0.4], [-40, 60], 0.9, 0.05, 100, [0, 0]),
          foliage('top-right', 326 / 407, 0.65, [0.35, -0.4], [20, 40], 0.95, 0.05, -100, [1, 0]),
        ],
      }
    case 'machuPicchu':
      return {
        sky: fgColor,
        texture: roller1,
        tint: '#1e736d',
        opacity: 0.5,
        textureScale: short ? 3 : 1,
        skyPiece: skyPiece('sun', 125 / 126, 0.15, 100, {
          offset: [150, windowHeight * (short ? -0.08 : -0.35)],
        }),
        monument: [
          {
            name: 'machu-picchu',
            ratio: 912 / 490,
            factor: 0.65,
            min: 230,
            fraction: short ? [0, 0.12] : [-0.05, -0.12],
            drag: short ? 0.1 : -1,
          },
        ],
        foreground: [
          foliage('foreground-back', 1336 / 384, 0.6, [0, 0.2], [0, 60], 0.9, 0.05, 150),
          foliage('foreground-front', 619 / 521, 0.6, [-0.35, 0.4], [20, 40], 1.2, 0.2, -50),
        ],
      }
    case 'tajMahal': {
      const mangoScale = Math.max(0, width - 400) / 1000
      return {
        sky: fgColor,
        texture: roller2,
        tint: bgColor,
        opacity: 0.7,
        textureScale: short ? 3 : 1.15,
        flipY: true,
        skyPiece: skyPiece('sun', 1, 0.3, 140, {
          offset: short ? [-100, -0.02 * windowHeight] : [-150, -0.34 * windowHeight],
        }),
        monument: [
          {
            name: 'taj-mahal',
            ratio: 730 / 438,
            factor: 0.6,
            min: 230,
            fraction: [0, short ? 0.12 : -0.15],
            drag: 0.05,
          },
          ...(short
            ? []
            : [
                {
                  name: 'pool',
                  ratio: 1038 / 440,
                  factor: 0.6,
                  min: 230,
                  containerFraction: 0.6,
                  containerOrigin: 0.56,
                  drag: 0.05,
                },
              ]),
        ],
        foreground: [
          foliage(
            'foreground-right',
            376 / 503,
            0.5 + 0.4 * mangoScale,
            [0.3, 0],
            [20, 40],
            0.85,
            0.25,
            0,
            [1, 1],
          ),
          foliage(
            'foreground-left',
            340 / 519,
            0.6 + 0.3 * mangoScale,
            [-0.3, 0],
            [-40, 60],
            0.9,
            0.25,
            0,
            [0, 1],
          ),
        ],
      }
    }
    case 'christRedeemer':
      return {
        sky: fgColor,
        texture: roller1,
        tint: '#fae5c8',
        opacity: 0.8,
        textureScale: short ? 3.5 : 1.15,
        skyPiece: skyPiece('sun', 120 / 122, 0.25, 120, { fraction: [0.7, short ? -0.5 : -1.35] }),
        monument: [
          {
            name: 'redeemer',
            ratio: 769 / 674,
            factor: 1,
            anchor: bottom,
            fraction: [0, short ? 0.5 : 0.1],
            drag: 0.7,
          },
        ],
        foreground: [
          foliage('foreground-left', 575 / 455, 0.65, [-0.25, 0.05], [-140, 60], 0.95, 0.15, -100),
          foliage('foreground-right', 575 / 430, 0.55, [0.35, 0.2], [120, 40], 0.9, 0.1, 100),
        ],
      }
    case 'pyramidsGiza':
      return {
        sky: fgColor,
        texture: roller2,
        tint: '#797fd8',
        opacity: 0.75,
        textureScale: short ? 4 : 1.15,
        flipY: true,
        skyPiece: skyPiece('moon', 1, 0.15, 100, {
          offset: [120, windowHeight * (short ? -0.05 : -0.35)],
          drag: 0.05,
        }),
        monument: [
          {
            name: 'pyramids',
            ratio: 727 / 362,
            factor: 0.5,
            min: 300,
            fraction: short ? [0.015, 0.17] : [0, -0.15],
            drag: short ? -0.2 : -2,
          },
        ],
        foreground: [
          foliage('foreground-back', 1421 / 450, 0.55, [0.2, -0.01], [20, 40], 0.95, 0.1, 150),
          foliage('foreground-front', 1307 / 440, 0.55, [-0.09, 0.02], [-40, 60], 0.9, 0.25, -150),
        ],
      }
  }
}

type Cloud = readonly [x: number, y: number, scale: number, flipX: number, flipY: number]
// Fractions generated by the three seeded clouds from each upstream illustration.
const cloudLayouts: Record<WonderId, readonly Cloud[]> = {
  greatWall: [
    [0.02478, 0.73959, 0.99059, -1, -1],
    [0.56058, 0.06007, 0.76219, 1, -1],
    [0.31628, 0.29457, 0.8362, 1, -1],
  ],
  petra: [
    [0.1963, 0.4751, 0.82754, -1, -1],
    [0.0143, 0.03373, 0.85824, -1, -1],
    [0.54515, 0.06572, 0.92047, 1, 1],
  ],
  colosseum: [
    [0.5785, 0.25563, 0.97599, 1, -1],
    [0.28735, 0.49449, 0.89587, 1, 1],
    [0.59446, 0.89149, 0.74127, -1, -1],
  ],
  chichenItza: [
    [0.00078, 0.00962, 0.86739, 1, -1],
    [0.79966, 0.18694, 0.91779, 1, -1],
    [0.34174, 0.50935, 0.99021, 1, 1],
  ],
  machuPicchu: [
    [0.86535, 0.16237, 0.96706, 1, 1],
    [0.88268, 0.94684, 0.71217, -1, 1],
    [0.52135, 0.26925, 0.95134, 1, -1],
  ],
  tajMahal: [
    [0.00078, 0.00962, 0.86739, 1, -1],
    [0.79966, 0.18694, 0.91779, 1, -1],
    [0.34174, 0.50935, 0.99021, 1, 1],
  ],
  christRedeemer: [
    [0.50483, 0.77663, 0.91877, 1, 1],
    [0.54787, 0.39309, 0.95489, 1, -1],
    [0.27989, 0.5584, 0.83105, 1, -1],
  ],
  pyramidsGiza: [
    [0.77513, 0.47828, 0.81085, -1, 1],
    [0.48758, 0.06614, 0.92773, -1, 1],
    [0.56824, 0.20407, 0.97461, -1, -1],
  ],
}

function frame(left: number, top: number, width: number, height: number) {
  return { position: 'absolute' as const, left, top, width, height }
}

interface EntranceProps {
  children: ReactNode
  layout: ReturnType<typeof frame>
  from?: Pair
  fromScale?: number
  duration: number
}

function Entrance({ children, layout, from = zero, fromScale = 1, duration }: EntranceProps) {
  const ref = useRef<ViewRef>(null)
  const [x, y] = from
  useLayoutEffect(() => {
    const view = ref.current
    if (!view || duration === 0) return
    view.opacity = 0
    view.setTranslation(x, y, 0)
    view.setScale(fromScale, fromScale, 1)
    const animation = view.animate(duration, AnimationCurve.EaseOut, () => {
      view.opacity = 1
      view.setTranslation(0, 0, 0)
      view.setScale(1, 1, 1)
    })
    animation.startAnimation()
    return () => animation.stopAnimation(true)
  }, [duration, x, y, fromScale])
  return (
    <View ref={ref} layout={layout}>
      {children}
    </View>
  )
}

function Texture({ scene, width, height }: { scene: Scene; width: number; height: number }) {
  const ratio = scene.texture === roller1 ? 2048 / 2551 : 2048 / 2738
  const tileWidth = Math.min(width, height * ratio)
  const tileHeight = tileWidth / ratio
  const scale = scene.textureScale
  // BoxFit.contain repeats the unscaled bitmap from the top center, then scales
  // and flips the painted field around the center of the viewport.
  const tiles: ReactNode[] = []
  const sideRepeats = Math.ceil((width - tileWidth) / (2 * tileWidth))
  for (let col = -sideRepeats; col <= sideRepeats; col++) {
    for (let row = 0; row < Math.ceil(height / tileHeight); row++) {
      const cx = width / 2 + (scene.flipX ? -1 : 1) * col * tileWidth * scale
      const cy = height / 2 + (scene.flipY ? -1 : 1) * ((row + 0.5) * tileHeight - height / 2) * scale
      const w = tileWidth * scale,
        h = tileHeight * scale
      if (cx + w / 2 <= 0 || cx - w / 2 >= width || cy + h / 2 <= 0 || cy - h / 2 >= height) continue
      tiles.push(
        <Image
          key={col + '/' + row}
          image={scene.texture}
          resizeMode="stretch"
          layout={frame(cx - w / 2, cy - h / 2, w, h)}
          style={{
            tintColor: scene.tint,
            opacity: scene.opacity,
            scaleX: scene.flipX ? -1 : 1,
            scaleY: scene.flipY ? -1 : 1,
          }}
        />,
      )
    }
  }
  return <>{tiles}</>
}

function Clouds({ id, width, height }: { id: WonderId; width: number; height: number }) {
  return (
    <View layout={{ ...frame(0, 0, width, height), overflow: 'hidden' }}>
      {cloudLayouts[id].map(([x, y, scale, flipX, flipY], index) => {
        const w = 500 * scale
        const h = (w * 55) / 278
        return (
          <Entrance
            key={index}
            layout={frame(-200 + x * (width + 100), 50 + y * (height - 100), w, h)}
            duration={1.5}
            from={[index % 2 ? 1000 : -1000, 0]}
          >
            <Image
              image={art['cloud-white']}
              resizeMode="stretch"
              layout={frame(0, 0, w, h)}
              style={{ opacity: 0.4, scaleX: scale * flipX, scaleY: scale * flipY }}
            />
          </Entrance>
        )
      })}
    </View>
  )
}

function Shade({
  color,
  opacity,
  width,
  height,
}: {
  color: string
  opacity: number
  width: number
  height: number
}) {
  const opaque =
    color +
    Math.round(Math.min(1, opacity) * 255)
      .toString(16)
      .padStart(2, '0')
  return (
    <View
      layout={frame(0, height * 0.4, width, height * 0.6)}
      style={{
        background: {
          type: 'linear-gradient',
          colors: [color + '00', opaque],
          start: { x: 0.5, y: 0 },
          end: { x: 0.5, y: 1 },
        },
      }}
    />
  )
}

interface IllustrationProps {
  wonder: Wonder
  width: number
  height: number
  short?: boolean
  zoom?: number
}

export function Illustration({ wonder, width, height, short = false, zoom = 0 }: IllustrationProps) {
  const root = useRootContext()
  if (width <= 0 || height <= 0) return null
  const windowHeight = short ? root.view.getFrame().height || height : height
  const scene = getScene(wonder, short, windowHeight, width)
  const assets: Record<string, ImageLoader> = scenes[wonder.id]

  function renderPiece(piece: Piece, layer: 'sky' | 'monument' | 'foreground') {
    const available = height * (piece.containerFraction ?? 1)
    const nominal = Math.max(piece.min ?? 0, available * piece.factor)
    const h = Math.min(available, nominal)
    const w = h * piece.ratio
    const [fx, fy] = piece.fraction ?? zero
    const [dx, dy] = piece.offset ?? zero
    const [ax, ay] = piece.anchor ?? center
    const wide = Math.max(0, Math.min(1, (width - 400) / 1100))
    const left =
      (width - Math.min(width, w)) * ax +
      (Math.min(width, w) - w) / 2 +
      dx +
      nominal * piece.ratio * fx +
      wide * (piece.wideOffset ?? 0)
    const top =
      (available - h) * ay +
      height * (piece.containerOrigin ?? 0) +
      dy +
      nominal * fy +
      (short && layer === 'monument' ? 10 : 0)
    const layerZoom = short || layer === 'sky' ? 1 : zoom * (layer === 'foreground' ? 0.4 : 0.05)
    const scale = 1 + (piece.drag ?? 0) * layerZoom
    return (
      <Entrance
        key={wonder.id + piece.name}
        layout={frame(left, top, w, h)}
        from={piece.enter}
        fromScale={piece.enterScale}
        duration={short ? 0 : 0.45}
      >
        <Image
          image={assets[piece.name]}
          resizeMode="stretch"
          layout={frame(0, 0, w, h)}
          style={{ scale }}
        />
      </Entrance>
    )
  }

  return (
    <View
      layout={{
        width,
        height,
        overflow: short && wonder.id !== 'christRedeemer' ? 'visible' : 'hidden',
      }}
    >
      <View
        layout={{ ...frame(0, 0, width, height), overflow: 'hidden' }}
        style={{ background: scene.sky }}
      >
        <Texture scene={scene} width={width} height={height} />
        {renderPiece(scene.skyPiece, 'sky')}
      </View>
      {!short && <Clouds key={wonder.id} id={wonder.id} width={width} height={height / 2} />}
      {scene.monument.map((piece) => renderPiece(piece, 'monument'))}
      {!short && (
        <>
          <Shade color={wonder.bgColor} opacity={0.6625 + zoom * 0.2} width={width} height={height} />
          {scene.foreground.map((piece) => renderPiece(piece, 'foreground'))}
          <Shade color={wonder.bgColor} opacity={0.75 + zoom * 0.2} width={width} height={height} />
        </>
      )}
    </View>
  )
}
