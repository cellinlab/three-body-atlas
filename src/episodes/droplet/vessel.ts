import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { outfit, type Point, type Station } from './vessel-outfit.ts'

export const classes = ['巡星级', '弧光级', '远帆级'] as const

// A survey vessel with a layered ceramic prow, an exposed keel and two
// detached drive pods. All stations are in thousandths of one ship length.

const bone = new Color(0xe6e2d3)
const alloy = new Color(0x748597)
const steel = new Color(0x475568)
const carbon = new Color(0x202b39)
const shadow = new Color(0x101723)
const lamps = new Color(2.9, 2.35, 1.32)
const halo = new Color(0.31, 1.52, 3.9)
const plasma = new Color(3.8, 8.5, 14)

export function vesselGeometry(detailed: boolean, variant = 0, hero = false): BufferGeometry {
  const pearl = [new Color(0xbec7cc), new Color(0xc5dedb), new Color(0xcebea6)][variant] || bone
  const copper = [new Color(0xc28b50), new Color(0x2d99ae), new Color(0xe16431)][variant] || alloy
  const hullSkin = [new Color(0xe6e2d3), new Color(0x9db6ba), new Color(0x756958)][variant] || bone
  const positions: number[] = []
  const colours: number[] = []

  function triangle(a: Point, b: Point, c: Point, colour: Color) {
    positions.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colours.push(colour.r, colour.g, colour.b)
  }

  // Sweep convex transverse frames from bow to stern. Sharp edges are
  // deliberate: a rolling light should pick out one facet at a time.
  function loft(x: number, y: number, colour: Color, sections: Station[], bevel = 0.33, aft = colour) {
    const rings = sections.map(([z, w, h, dy = 0, dx = 0]) => {
      const v = 1 - bevel
      const xy = bevel
        ? [
            [1, -v],
            [1, v],
            [v, 1],
            [-v, 1],
            [-1, v],
            [-1, -v],
            [-v, -1],
            [v, -1],
          ]
        : [
            [1, -1],
            [1, 1],
            [-1, 1],
            [-1, -1],
          ]
      return xy.map(([u, t]): Point => [x + dx + w * u, y + dy + h * t, z])
    })
    const first = rings[0]
    const last = rings[rings.length - 1]
    for (let i = 1; i < first.length - 1; i++) {
      triangle(first[0], first[i + 1], first[i], colour)
      triangle(last[0], last[i], last[i + 1], aft)
    }
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1],
        b = rings[k]
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length
        triangle(a[i], a[j], b[j], colour)
        triangle(a[i], b[j], b[i], colour)
      }
    }
  }
  function block(x: number, y: number, z: number, w: number, h: number, l: number, colour: Color) {
    loft(
      x,
      y,
      colour,
      [
        [z - l / 2, w / 2, h / 2],
        [z + l / 2, w / 2, h / 2],
      ],
      0
    )
  }

  if (!detailed) {
    loft(
      0,
      0,
      pearl,
      [
        [-500, 22, 14],
        [-307, 66, 39],
        [-104, 53, 37],
        [82, 38, 27],
        [365, 42, 27],
      ],
      0
    )
    loft(
      0,
      48,
      bone,
      [
        [-200, 14, 3],
        [-34, 23, 32],
        [2, 18, 21],
      ],
      0
    )
    loft(
      0,
      -41,
      steel,
      [
        [-144, 14, 5],
        [-45, 9, 39],
      ],
      0
    )
    block(0, 0, 169, 197, 31, 78, steel)
    for (const s of [-1, 1]) {
      loft(
        s * 95,
        0,
        alloy,
        [
          [-75, 12, 16, 0, -24 * s],
          [160, 60, 47],
          [466, 48, 44],
          [500, 29, 29],
        ],
        0,
        plasma
      )
    }
  } else {
    // Skeleton, inset equatorial belt and split foredeck.
    loft(0, 0, steel, [
      [-500, 22, 13],
      [-323, 61, 35],
      [-161, 54, 38],
      [-67, 43, 31],
      [65, 19, 24],
      [382, 16, 20],
    ])
    loft(
      0,
      0,
      carbon,
      [
        [-498, 23, 7],
        [-306, 65, 12],
        [-113, 53, 13],
        [-48, 41, 8],
      ],
      0.22
    )
    for (const d of [-1, 1]) {
      loft(0, d * 20, pearl, [
        [-495, 24, 5, -9 * d],
        [-340, 61, 14, 4 * d],
        [-316, 66, 14, 5 * d],
      ])
      loft(0, d * 25, hullSkin, [
        [-310, 67, 14],
        [-222, 63, 17, 2 * d],
        [-170, 58, 17, 2 * d],
      ])
      loft(0, d * 26, pearl, [
        [-165, 59, 17],
        [-86, 49, 11, -2 * d],
      ])
      block(0, d * 42, -261, 9, 5, 95, copper)
      block(0, d * 25, 190, 25, 6, 375, steel)
    }
    loft(0, 37, alloy, [
      [-303, 10, 3],
      [-178, 27, 15],
      [-77, 29, 18],
      [-44, 20, 10],
    ])
    loft(0, 55, bone, [
      [-192, 11, 3, -6],
      [-98, 23, 9],
      [-83, 22, 9],
    ])
    loft(0, 44, carbon, [
      [-90, 22, 9],
      [-47, 22, 26],
      [-6, 14, 32],
    ])
    block(0, 69, -24, 44, 4, 28, lamps)
    loft(
      0,
      75,
      pearl,
      [
        [-49, 18, 3],
        [-4, 26, 5],
      ],
      0.22
    )
    loft(0, -42, steel, [
      [-159, 13, 7],
      [-85, 20, 26],
      [-37, 9, 38],
    ])
    // Bridge glazing and survey booms.
    block(0, 62, -43, 42, 4, 13, shadow)
    block(0, 62, -49, 36, 2, 3, lamps)
    for (const side of [-1, 1]) {
      block(12 * side, 54, -49, 7, 5, 23, alloy)
      block(8 * side, 71, -121, 2, 18, 2, steel)
      block(8 * side, 78, -121, 4, 3, 3, copper)
    }

    // Machinery along the spine, visible between the outboard pods.
    for (let i = 0; i < 9; i++) {
      const z = 33 + i * 39
      block(0, 0, z, 48, 47, 31, i % 3 === 0 ? alloy : carbon)
      block(0, 26, z, 39, 9, 18, i % 4 === 0 ? copper : steel)
      block(0, 30, z, 16, 7, 25, pearl)
    }

    for (const s of [-1, 1]) {
      const x = s * 95
      // Wide splayed forks leave open slots through the airframe.
      loft(0, 0, alloy, [
        [-194, 10, 13, 0, 44 * s],
        [-36, 16, 17, 0, 83 * s],
        [68, 18, 20, 0, x],
      ])
      for (const z of [111, 292]) {
        block(61 * s, -5, z, 88, 21, 31, steel)
        block(54 * s, 7, z, 56, 6, 17, copper)
      }
      for (let i = 0; i < 13; i++) {
        const z = -302 + i * 14
        const offset = 66 - i * 0.91
        block(s * offset, 0, z, 3, 3, 7, i % 5 === 2 ? shadow : lamps)
      }
      block(s * 30, 29, -314, 18, 6, 118, alloy)
      block(s * 30, 31, -318, 9, 6, 97, bone)
      block(s * 34, 43, -232, 10, 3, 42, steel)
      block(s * 34, 44, -231, 5, 3, 31, lamps)

      // Recessed service tracks, hatches and running lights on the prow.
      loft(
        0,
        0,
        shadow,
        [
          [-472, 3, 2, 18, s * 12],
          [-340, 4, 2, 37, s * 22],
        ],
        0
      )
      loft(
        0,
        0,
        pearl,
        [
          [-455, 1.6, 2, 21, s * 13],
          [-348, 2, 2, 37, s * 21],
        ],
        0
      )
      for (let i = 0; i < 5; i++) {
        block(s * 14, 43, -251 + i * 8, 12, 3, 3, steel)
        block(s * 40, 42, -159 + i * 7, 8, 4, 4, alloy)
      }
      block(s * 20, 31, -5, 12, 8, 36, steel)
      for (let i = 0; i < 8; i++) {
        block(s * 25, 12, 44 + i * 39, 6, 8, 14, i % 2 ? copper : alloy)
        block(s * 20, -21, 30 + i * 39, 7, 7, 15, pearl)
      }
      block(s * 21, 19, 197, 4, 4, 333, alloy)

      // Porcelain shells over darker pressure vessels.
      loft(
        x,
        0,
        carbon,
        [
          [-65, 14, 16, 0, -14 * s],
          [105, 44, 39],
          [408, 46, 46],
          [484, 37, 37],
        ],
        0.55
      )
      loft(x, 0, pearl, [
        [-58, 12, 18, 0, -12 * s],
        [62, 39, 37],
        [99, 44, 41],
      ])
      loft(x, 0, copper, [
        [105, 44, 41],
        [116, 45, 42],
      ])
      loft(x, 0, hullSkin, [
        [122, 46, 43],
        [178, 54, 47],
        [215, 54, 47],
      ])
      loft(x, 0, pearl, [
        [221, 54, 47],
        [262, 51, 46],
      ])
      block(s * 150, 0, 199, 10, 15, 96, steel)
      block(s * 154, 0, 200, 2, 6, 71, lamps)
      for (const d of [-1, 1]) {
        block(x + 13 * s, 46 * d, 198, 27, 7, 93, alloy)
        block(x + 13 * s, 49 * d, 198, 14, 5, 65, steel)
        block(x - 27 * s, 39 * d, 293, 12, 13, 105, pearl)
        block(x + 34 * s, 29 * d, 289, 9, 16, 87, copper)
      }
      for (let i = 0; i < 6; i++) {
        block(x - 15 * s, 47, 181 + i * 6, 17, 3, 3, steel)
        block(x - 15 * s, 48, 181 + i * 6, 10, 3, 1.5, i % 2 ? halo : alloy)
        block(147 * s, 17, 157 + i * 12, 5, 6, 7, i % 2 ? lamps : alloy)
      }
      loft(
        x,
        0,
        steel,
        [
          [-38, 6, 1, 21, -11 * s],
          [81, 12, 2, 39],
        ],
        0
      )
      loft(
        x,
        0,
        bone,
        [
          [-19, 4, 2, 25, -9 * s],
          [53, 6, 2, 36],
        ],
        0
      )
      // Alternating radiator fins and the segmented drive collar.
      for (let i = 0; i < 7; i++) {
        const z = 272 + 10 * i
        loft(
          x,
          0,
          i % 2 ? steel : alloy,
          [
            [z, 49, 47],
            [z + 4, 49, 47],
          ],
          0.54
        )
      }
      loft(
        x,
        0,
        alloy,
        [
          [341, 54, 52],
          [365, 54, 52],
          [391, 45, 45],
        ],
        0.53
      )
      loft(
        x,
        0,
        steel,
        [
          [398, 49, 49],
          [458, 48, 48],
        ],
        0.57
      )
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5
        block(x + 48 * Math.cos(a), 48 * Math.sin(a), 424, 9, 9, 54, i % 2 ? pearl : alloy)
      }
      loft(
        x,
        0,
        carbon,
        [
          [461, 45, 45],
          [486, 44, 44],
          [498, 39, 39],
        ],
        0.58
      )
      loft(
        x,
        0,
        halo,
        [
          [496, 36, 36],
          [499, 35, 35],
        ],
        0.58
      )
      loft(
        x,
        0,
        plasma,
        [
          [499, 26, 26],
          [500, 26, 26],
        ],
        0.58
      )
    }
  }

  outfit(
    { triangle, loft, block },
    { alloy, steel, pearl, copper, lamps, carbon, shadow, bone, plasma, halo },
    variant,
    detailed,
    hero
  )
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.scale(0.001, 0.001, 0.001)
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
