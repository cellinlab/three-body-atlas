import { Color, Vector3 } from 'three'

export type Station = [z: number, halfWidth: number, halfHeight: number, dy?: number, dx?: number]
export type Point = [x: number, y: number, z: number]
type Builder = {
  triangle: (a: Point, b: Point, c: Point, colour: Color) => void
  loft: (x: number, y: number, colour: Color, sections: Station[], bevel?: number) => void
  block: (x: number, y: number, z: number, w: number, h: number, l: number, colour: Color) => void
}
type Paint = Record<
  'alloy' | 'steel' | 'pearl' | 'copper' | 'lamps' | 'carbon' | 'shadow' | 'bone' | 'plasma' | 'halo',
  Color
>

export function outfit(
  { triangle, loft, block }: Builder,
  paint: Paint,
  variant: number,
  detailed: boolean,
  hero: boolean
) {
  const { alloy, steel, pearl, copper, lamps, carbon, shadow, bone, halo } = paint
  const tau = Math.PI * 2
  const darkGlass = new Color(0x162537)
  const amber = new Color(4, 0.66, 0.075)
  const trim = [copper, steel, alloy, pearl, pearl]
  // Square or rectangular section tube oriented along a span. The two
  // transverse vectors are right-handed with respect to the beam.
  function girder(a: Point, b: Point, w: number, h: number, c: Color) {
    const axis = new Vector3().fromArray(b).sub(new Vector3().fromArray(a)).normalize()
    const ref = Math.abs(axis.z) < 0.97 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)
    const u = new Vector3().crossVectors(axis, ref).normalize()
    const v = new Vector3().crossVectors(axis, u).multiplyScalar(h / 2)
    u.multiplyScalar(w / 2)
    const corners = (p: Point) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(
        ([i, j]) => new Vector3(...p).addScaledVector(u, i).addScaledVector(v, j).toArray() as Point
      )
    const start = corners(a),
      end = corners(b)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      triangle(start[i], start[j], end[i], c)
      triangle(start[j], end[j], end[i], c)
    }
    for (let i = 1; i < 3; i++) {
      triangle(start[0], start[i + 1], start[i], c)
      triangle(end[0], end[i], end[i + 1], c)
    }
  }

  // Arc Light carries an elliptical observatory array. A thin silhouette
  // preserves the aperture at a distance without drawing the trusses.
  if (variant === 1) {
    const n = detailed ? 24 : 8
    const rim = (a: number, r: number, z: number): Point => [
      r * 177 * Math.cos(a),
      r * 101 * Math.sin(a),
      z,
    ]
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      if (!detailed) {
        for (const side of [-1, 1]) {
          const z = -197 + side * 19
          const a0 = rim(a, 0.81, z),
            b0 = rim(b, 0.81, z),
            a1 = rim(a, 1.11, z),
            b1 = rim(b, 1.11, z)
          triangle(a0, side > 0 ? a1 : b0, side > 0 ? b0 : a1, pearl)
          triangle(a1, side > 0 ? b1 : b0, side > 0 ? b0 : b1, pearl)
        }
        triangle(rim(a, 1.11, -216), rim(b, 1.11, -216), rim(a, 1.11, -178), alloy)
        triangle(rim(b, 1.11, -216), rim(b, 1.11, -178), rim(a, 1.11, -178), alloy)
        continue
      }
      girder(rim(a, 1, -197), rim(b, 1, -197), 18, 34, steel)
      girder(
        rim(a + 0.009, 1.055, -197),
        rim(b - 0.009, 1.055, -197),
        14,
        49,
        i % 6 === 0 ? copper : pearl
      )
      girder(rim(a, 0.936, -202), rim(b, 0.936, -202), 8, 17, carbon)
      girder(rim(a + 0.028, 0.975, -221), rim(b - 0.028, 0.975, -221), 2, 2, i % 3 ? lamps : halo)
      if (i % 3 === 0) {
        girder(rim(a, 0.21, -185), rim(a, 1, -183), 8, 17, alloy)
        girder(rim(a, 0.21, -256), rim(a, 0.96, -209), 5, 6, copper)
      }
      if (hero) {
        for (const d of [-1, 1]) {
          const z = -197 + 25 * d
          girder(rim(a, 0.91, z), rim(b, 1.04, z), 1.4, 2, alloy)
          girder(rim(a, 1.04, z), rim(b, 0.91, z), 1.4, 2, alloy)
          for (let j = 0; j < 5; j++) {
            const x = a + (j * (b - a)) / 5
            girder(rim(x, 1.06, z), rim(x + 0.031, 1.06, z), 1.4, 2.5, j % 3 ? halo : carbon)
          }
        }
      }
    }
  }
  // Far Sail has paired lateral thermal vanes with bronze edge spars.
  if (variant === 2) {
    for (const s of [-1, 1]) {
      loft(
        0,
        0,
        alloy,
        [
          [-417, 4, 4, 0, s * 38],
          [-117, 72, 14, 0, s * 133],
          [53, 30, 12, 0, s * 156],
        ],
        0
      )
      if (!detailed) {
        const a: Point = [s * 118, -106, 107],
          b: Point = [s * 118, 106, 107],
          c: Point = [s * 118, 0, 13]
        triangle(a, b, c, steel)
        triangle(c, b, a, steel)
        continue
      }
      loft(
        0,
        0,
        copper,
        [
          [-406, 3, 5, 0, s * 44],
          [-117, 5, 20, 0, s * 203],
          [54, 4, 13, 0, s * 184],
        ],
        0.2
      )
      loft(
        0,
        0,
        carbon,
        [
          [-342, 8, 10, 0, s * 65],
          [-117, 59, 18, 0, s * 132],
          [42, 17, 12, 0, s * 153],
        ],
        0.12
      )
      loft(
        0,
        0,
        pearl,
        [
          [-228, 4, 9, 0, s * 95],
          [-85, 16, 36, 0, s * 107],
          [167, 12, 23, 0, s * 113],
        ],
        0.3
      )
      for (const d of [1, -1]) {
        for (let i = 0; i < 18; i++) {
          const z = -295 + i * 18
          const inner = s * (73 + (i < 10 ? i * 2 : 20 + (i - 10) * 6))
          const outer = s * (i < 10 ? 98 + i * 9 : 188 - (i - 10) * 2)
          const y = d * (i < 10 ? 14 + i * 0.6 : 20 - (i - 10) * 0.6)
          girder([inner, y, z], [outer, y, z + 9], 9, 2, i % 4 ? darkGlass : steel)
          if (hero)
            for (let j = 0; j < 3; j++) {
              const dz = z - 2 + j * 2
              girder(
                [inner, y + d * 1.8, dz],
                [outer, y + d * 1.8, dz + 9],
                0.7,
                0.8,
                j === 0 ? copper : alloy
              )
            }
        }
        girder([s * 44, d * 13, -301], [s * 152, d * 18, -71], 5, 7, pearl)
      }
      loft(
        s * 118,
        0,
        steel,
        [
          [13, 5, 9],
          [72, 8, 75],
          [107, 8, 106],
          [121, 8, 102],
        ],
        0.15
      )
      block(s * 118, 0, 107, 18, 213, 7, copper)
      block(s * 118, 0, 107, 20, 185, 3, alloy)
      block(s * 118, 104, 107, 8, 6, 9, lamps)
    }
  }
  if (!detailed) return

  // Thick painted metal pads support the four registration decals. Their
  // flat face positions are shared with the overlays in registry.ts.
  for (const s of [-1, 1]) {
    block(64 * s, 22, -259, 10, 22, 90, alloy)
    block(68 * s, 22, -259, 3, 20, 85, carbon)
    block(69 * s, 22, -259, 2, 18, 83, pearl)
    block(95 * s, 48, 188, 46, 8, 92, alloy)
    block(95 * s, 52, 188, 38, 2, 85, pearl)
    block(95 * s, 53, 188, 23, 1, 81, bone)
    for (const d of [-1, 1]) {
      block(68 * s, 22, -259 + d * 46, 3, 18, 4, copper)
      block(95 * s, 51, 188 + d * 45, 45, 5, 3, copper)
      // Split radiator winglets and inspection scaffolds.
      block(57 * s, 11 * d, 198, 49, 6, 17, steel)
      block(35 * s, 20 * d, 112, 10, 9, 123, pearl)
      block(35 * s, 22 * d, 166, 12, 7, 16, copper)
      for (let i = 0; i < 4; i++) {
        const z = 303 + i * 15
        block(36 * s, 8 * d, z, 37, 10, 8, i % 2 ? alloy : carbon)
      }
    }
    block(30 * s, -38, -213, 10, 18, 55, carbon)
    block(30 * s, -48, -214, 7, 4, 32, copper)
    block(20 * s, 31, 17, 5, 20, 9, copper)
    block(20 * s, 45, 17, 2, 18, 2, pearl)
    block(20 * s, 55, 17, 3, 3, 3, s === 1 ? amber : halo)
  }
  if (!hero) return
  // At inspection distance, service access, nested ducts, ribbed backs,
  // and mechanical joints supply scale even with all textures disabled.
  const scallop = (x: number, y: number, z: number, r: number, a: number): Point => [
    x + r * Math.cos(a),
    y + r * Math.sin(a),
    z,
  ]
  for (const s of [-1, 1]) {
    const x = 95 * s
    // An annulus of individually shaded drive tiles and their back braces.
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24,
        b = (tau * (i + 1)) / 24
      const along = (z: number, r: number, c: Color, w: number, h: number) => {
        girder(scallop(x, 0, z, r, a + 0.018), scallop(x, 0, z, r, b - 0.018), w, h, c)
      }
      along(498.7, 37, trim[i % 5], 4, 2)
      along(499, 29, i % 4 ? halo : lamps, 1.8, 1.2)
      along(490, 43, i % 6 === 0 ? copper : steel, 3.5, 11)
      along(485, 45, carbon, 3, 2.5)
      along(394, 47, alloy, 4, 8)
      along(458, 50, steel, 2, 3)
      if (i % 2 === 0) {
        girder(scallop(x, 0, 383, 47, a), scallop(x, 0, 465, 49, a), 3.7, 3.7, copper)
        girder(scallop(x, 0, 391, 48, a + 0.08), scallop(x, 0, 462, 50, a + 0.08), 2.4, 2.4, pearl)
        girder(scallop(x, 0, 471, 45, a), scallop(x, 0, 485, 46, a), 6, 6, alloy)
      }
    }
    // Exposed centreline conduits connect the port and starboard sections.
    for (let j = 0; j < 8; j++) {
      const z = 42 + j * 39
      block(27 * s, 0, z, 7, 15, 29, alloy)
      block(31 * s, 0, z, 2, 9, 19, shadow)
      for (let k = 0; k < 4; k++) block(32 * s, 0, z - 7 + k * 5, 2, 7, 2, trim[(k + j) % 5])
      block(19 * s, 14, z, 15, 4, 8, copper)
      girder([24 * s, -19, z - 17], [40 * s, 7, z + 17], 2.5, 3, pearl)
      girder([24 * s, 19, z - 17], [40 * s, -7, z + 17], 2.5, 3, steel)
    }
    for (const d of [-1, 1]) {
      block(42 * s, 7 * d, 193, 6, 8, 287, carbon)
      block(43 * s, 11 * d, 193, 3, 3, 287, alloy)
      for (let i = 0; i < 12; i++) block(43 * s, 11 * d, 58 + 24 * i, 8, 5, 4, i % 3 ? steel : copper)

      // Antennas, transverse trusses and a dorsal service fabric.
      for (let j = 0; j < 4; j++) {
        const z = 17 + j * 83
        girder([20 * s, 24 * d, z], [64 * s, 22 * d, z + 24], 2.5, 1.8, alloy)
        girder([20 * s, 24 * d, z + 24], [64 * s, 22 * d, z], 2.5, 1.8, alloy)
        block(23 * s, 26 * d, z, 5, 6, 10, copper)
      }
      block(x + 8 * s, d * 52, 353, 15, 3, 27, steel)
      for (let i = 0; i < 6; i++) {
        block(x + 8 * s, 54 * d, 343 + i * 4, 14, 2, 2, i % 2 ? copper : pearl)
        block(x + 9 * s, d * 38, 65 + i * 5, 17, 3, 3, i % 2 ? alloy : steel)
      }
      block(x + 31 * s, 28 * d, 158, 4, 19, 56, copper)
      block(x + 34 * s, 28 * d, 158, 2, 7, 38, carbon)
      // Broad cooling vanes with a slotted edging strip, a cable chase,
      // and staggered maintenance hatches underneath.
      for (let i = 0; i < 9; i++) {
        const z = 135 + i * 13
        block(146 * s, d * 16, z, 8, 7, 11, steel)
        block(149 * s, d * 17, z, 4, 5, 7, i % 4 ? alloy : lamps)
        block(x - 20 * s, 44 * d, z, 11, 6, 8, i % 3 ? alloy : steel)
      }
      if (s === 1)
        for (let j = 0; j < 4; j++) {
          const z = 81 + j * 65
          block(0, 28 * d, z, 25, 10, 49, steel)
          block(0, 34 * d, z, 22, 3, 41, shadow)
          for (let i = 0; i < 6; i++) {
            block(0, 36 * d, z - 16 + i * 6.2, 20, 2, 2.4, i % 3 ? alloy : pearl)
          }
        }
      // Hull tile relief goes around the upper and lower foredecks.
      for (let j = 0; j < 8; j++) {
        const z = -300 + j * 15
        const y = d * (40.5 + Math.min(4, j * 0.75))
        block(s * (51 - j * 0.75), y - d * 4, z, 15, 6, 13, carbon)
        block(s * (51 - j * 0.75), y - d * 2, z, 14, 5, 10, trim[(j + 2) % 5])
        block(s * 12, y, z, 6, 2, 10, j % 4 ? alloy : pearl)
        block(s * 24, y, z, 11, 2, 12, pearl)
      }
      // A frame of lateral optical ports thin enough to read as light.
      for (let j = 0; j < 15; j++) {
        const z = -453 + 8 * j
        const y = 5 * d
        const xx = s * (35 + (z + 453) * 0.24)
        block(xx, y, z, 2, 4, 6, shadow)
        block(xx + s, y, z, 1.2, 1.5, 4.8, j % 5 ? lamps : darkGlass)
      }
    }
    // Mechanical ports beneath the two registration plates.
    block(s * 65, -21, -264, 7, 22, 75, alloy)
    block(s * 69, -21, -264, 3, 18, 66, carbon)
    block(s * 71, -21, -264, 2, 13, 59, steel)
    for (let k = 0; k < 12; k++) {
      block(s * 73, -21, -292 + 5 * k, 2, 12, 3, k % 5 === 0 ? copper : pearl)
    }
    for (let j = 0; j < 5; j++) {
      block(s * 67, 9, -290 + j * 16, 4, 2, 9, lamps)
      block(s * 67, 35, -290 + j * 16, 4, 2, 8, steel)
    }
    // Recessed circular umbilical port on the side of each pod.
    block(s * 143, -1, 245, 9, 36, 40, alloy)
    block(s * 148, -1, 245, 4, 30, 36, carbon)
    const rim = (a: number, r: number): Point => [s * 151, Math.cos(a) * r - 1, 245 + Math.sin(a) * r]
    for (let j = 0; j < 16; j++) {
      const a = (j * tau) / 16,
        b = ((j + 1) * tau) / 16
      girder(rim(a, 13), rim(b, 13), 2, 2.5, j % 4 ? pearl : copper)
      girder(rim(a, 10), rim(b, 10), 1, 1.5, j % 3 ? alloy : lamps)
      if (j % 4 === 0) girder(rim(a, 6), rim(a, 15), 2, 3, steel)
    }
    block(s * 151, 0, 245, 2, 15, 2, copper)
    // The strip of glass wraps around the bridge. Roof and sill extend
    // beyond it, with staggered mullions and a row of small dark sunshades.
    for (const d of [-1, 1]) {
      block(22 * s, 69 + d * 1.57, -24, 4.6, 1.26, 29.8, d > 0 ? alloy : steel)
      block(0, 69 + d * 1.57, -24 + 14.1 * s, 44.2, 1.26, 2.3, steel)
      block(d * 21.1, 68.9, -24 + 14.3 * s, 2.25, 3.5, 1.4, carbon)
    }
    for (let i = 0; i <= 9; i++) {
      const z = -38 + (28 * i) / 9
      block(22.38 * s, 69, z, 1.1, 2.5, i % 3 ? 0.46 : 1.05, carbon)
      if (i % 3 === 0) girder([22.6 * s, 67.6, z], [24.1 * s, 70.6, z - 0.4], 0.38, 0.58, pearl)
    }
    for (let i = 1; i < 12; i++) {
      const x = -21 + 3.5 * i
      block(x, 69, -24 + 14.35 * s, i % 3 ? 0.5 : 1, 2.5, 1.1, carbon)
      if (s === 1) block(x * 0.84, 62, -49.9, 0.52, 2.4, 1.9, steel)
    }
    // Exposed underside of the overhang, supported on a narrower gallery.
    block(19.9 * s, 59.5, -29, 4, 15.5, 32.5, carbon)
    block(20.4 * s, 60.25, -30.5, 3.9, 12.2, 29.8, darkGlass)
    for (let row = 0; row < 3; row++) {
      const y = 56 + row * 3.8
      block(22.4 * s, y + 1.7, -30.5, 1.5, 0.55, 30, steel)
      for (let i = 0; i < 10; i++) {
        const z = -44 + i * 3
        const lit = (row * 3 + i) % 8
        block(22.4 * s, y, z, 0.5, 1.04, 2.18, lit === 0 ? steel : lit === 3 ? halo : lamps)
      }
    }
    for (let i = 0; i < 5; i++) {
      const z = -45.5 + i * 7.5
      girder([21 * s, 48, z - 1.5], [23 * s, 54, z], 1.3, 1.3, alloy)
      block(22.63 * s, 60.6, z, 1.1, 13.3, 0.56, alloy)
      block(23.3 * s, 53, z, 1.2, 1.4, 1.7, i % 2 ? copper : steel)
    }
    // Service walk with a guard rail, a recessed hatch and a short cable run.
    block(19 * s, 49, -29, 6, 8, 31, steel)
    block(20.5 * s, 45, -30, 8.4, 1.2, 32, alloy)
    block(24.4 * s, 47.8, -30, 0.34, 0.34, 32, pearl)
    for (let i = 0; i < 9; i++) block(24.4 * s, 46.5, -46 + i * 4, 0.36, 2.9, 0.36, steel)
    block(22 * s, 48.8, -35, 1.1, 6.6, 5, carbon)
    block(22.5 * s, 48.8, -35, 0.5, 5.5, 3.9, pearl)
    block(22.8 * s, 50.2, -35, 0.45, 1.2, 2.4, darkGlass)
    for (const y of [48, 49.3]) {
      block(22.22 * s, y, -23, 0.75, 0.72, 14, y === 48 ? alloy : copper)
      girder([22.22 * s, y, -16], [18 * s, y, -9], 0.7, 0.7, steel)
    }
    for (let i = 0; i < 3; i++) block(22.6 * s, 48.65, -29 + i * 6, 0.6, 2.6, 0.7, alloy)
    // Flush, sloped roof vents share the roof profile and its upper limit.
    const roof = (z: number) => 78 + ((z + 49) * 2) / 45
    const edge = (z: number) => s * (18 + ((z + 49) * 8) / 45)
    girder([s * 9, roof(-46), -46], [s * 9, roof(-23), -23], 6.4, 0.44, carbon)
    for (let i = 0; i < 10; i++) {
      const z = -44.8 + i * 2.28
      block(9 * s, roof(z) + 0.32, z, 5.5, 0.47, 1.3, i % 4 ? alloy : steel)
    }
    girder([edge(-48), 75.2, -48], [edge(-5), 75.2, -5], 0.8, 3.2, steel)
    for (let i = 0; i < 8; i++) {
      const z = -47 + i * 5.25
      girder([edge(z), 75.2, z], [edge(z + 4.6), 75.2, z + 4.6], 1.3, 2.15, i % 4 ? pearl : copper)
    }
    // A braced communications mast and faceted telescope housing on the
    // raised forward deck. The paired azimuth heads face outboard.
    for (let k = 0; k < 6; k++) block(13 * s, 50, -108 - k * 9, 7, 21, 3, steel)
    block(10 * s, 63.7, -94, 9.5, 2.3, 13, steel)
    block(10 * s, 65.5, -94, 7, 1.6, 8, alloy)
    for (const d of [-1, 1]) {
      girder([10 * s, 65, -94 + 4 * d], [10 * s, 72, -94], 1.12, 1, steel)
      girder([8 * s, 74, -121], [8 * s, 62.8, -121 + d * 7], 0.46, 0.46, alloy)
      block(s * 8, 70 + d * 3, -121, 3.6, 0.65, 3.6, copper)
    }
    block(s * 8, 76.5, -121, 1.25, 0.66, 14, pearl)
    for (let i = 0; i < 5; i++) block(s * 8, 77.7, -127 + 3 * i, 0.42, 2.6, 0.49, steel)
    block(10 * s, 69.6, -94, 2.25, 8, 2.25, copper)
    loft(10 * s, 73.2, pearl, [
      [-98, 2.6, 2.1],
      [-96, 3.45, 3],
      [-91, 3.45, 3],
      [-89, 2.6, 2.1],
    ])
    block(13.6 * s, 73.2, -94, 0.8, 3.9, 4.3, darkGlass)
    block(14 * s, 73.2, -94, 0.5, 1.6, 2.2, halo)
    block(12.2 * s, 75.7, -94, 5.2, 0.46, 5.7, steel)
    block(24 * s, 60, -22, 2, 20, 3, pearl)
    block(25 * s, 69, -22, 3, 3, 4, s === 1 ? amber : halo)
    // Forward illuminators and central navigation lens.
    for (let j = 0; j < 3; j++) {
      block(s * (6 + j * 5), 5, -499, 3, 4, 2, j === 0 ? lamps : halo)
      block(s * (6 + j * 5), -5, -499, 3, 2.5, 2, j === 0 ? copper : alloy)
    }
  }
}
