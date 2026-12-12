import { type P, Works, tau } from './architecture-mesh.ts'

const iron = 0x23252a,
  copper = 0xc88b44,
  gild = 0xe6b057,
  patinated = 0x467369
const leather = 0xcca575,
  lacquer = 0x87221b,
  ebony = 0x332021

// Suspended frame drum. Both heads have rolled edges, two concentric lines
// of brass studs and a starburst of worn dark mineral pigment.
export function drum(b: Works, trim: Works) {
  const x = -4.4,
    z = -5.2,
    y = 15.05
  const p = (a: number, r: number, d: number): P => [x + Math.cos(a) * r, y + Math.sin(a) * r, z + d]
  b.box(x, 13.146, z, 4.596, 0.292, 1.743, 0x58514a, 1, 0.152)
  b.box(x, 13.316, z, 4.35, 0.106, 1.646, ebony)
  for (const side of [-1, 1]) {
    const q = x + side * 1.768
    b.box(q, 13.475, z, 0.628, 0.318, 1.423, ebony)
    b.box(q, 15.267, z, 0.31, 3.814, 0.337, lacquer)
    for (const h of [13.645, 14.178, 16.155, 16.684]) {
      b.box(q, h, z, 0.363, 0.164, 0.389, iron)
      trim.box(q, h, z, 0.374, 0.043, 0.398, gild)
    }
    for (const s of [-1, 1]) {
      b.rod([q, 13.559, z + s * 0.61], [q, 14.643, z], 0.122, ebony, 4)
      trim.rod([q, 15.06, z + s * 0.13], [q, 15.06, z + s * 0.241], 0.121, copper, 14)
    }
    trim.rod([q, 15.06, z], [x + side * 1.326, 15.06, z], 0.11, iron, 10)
    b.box(q, 17.013, z, 0.51, 0.109, 0.496, ebony)
    trim.rod([q, 17.066, z], [q, 17.498, z], 0.183, gild, 8, 0.024)
  }
  b.box(x, 16.804, z, 4.756, 0.256, 0.413, ebony)
  b.box(x, 16.951, z, 4.891, 0.073, 0.451, lacquer)
  trim.box(x, 16.727, z, 4.811, 0.045, 0.429, copper)
  for (const side of [-1, 1]) {
    b.rod([x, y, z], [x, y, z + side * 0.462], 1.437, lacquer, 72, 1.324)
    b.rod([x, y, z + side * 0.433], [x, y, z + side * 0.536], 1.353, leather, 72, 1.325)
    b.rod([x, y, z + side * 0.534], [x, y, z + side * 0.548], 0.31, 0x733327, 48)
    for (let k = 0; k < 72; k++) {
      const a = (k * tau) / 72,
        h = ((k + 1) * tau) / 72
      const face = (r1: number, r2: number, tint: number, d: number) => {
        const lo = side > 0 ? a : h,
          hi = side > 0 ? h : a
        b.face(p(lo, r1, d * side), p(lo, r2, d * side), p(hi, r2, d * side), p(hi, r1, d * side), tint)
      }
      face(1.144, 1.165, ebony, 0.544)
      face(1.087, 1.113, 0x86362b, 0.544)
      face(0.854, 0.882, 0x875434, 0.544)
      if (k % 3 === 0) face(0.891, 0.988, 0xa96341, 0.546)
      face(0.363, 0.386, ebony, 0.547)
      if (k % 2 === 0)
        b.face(
          p(side > 0 ? a : h, 0.384, 0.551 * side),
          p((a + h) * 0.5, 0.788, 0.551 * side),
          p(side > 0 ? h : a, 0.384, 0.551 * side),
          null,
          0x965132
        )
      if (k % 3 === 0) b.rod(p(a, 1.438, 0), p(a, 1.346, 0.418 * side), 0.013, ebony, 5)
      for (const r of [1.198, 1.282])
        trim.rod(p(a, r, 0.534 * side), p(a, r, 0.576 * side), 0.027, gild, 6, 0.019)
    }
  }
}

// Cast bronze armillary sphere with independent horizon, meridian, and
// ecliptic circles, mounted in a square stone pier.
export function sphere(b: Works, trim: Works) {
  const x = 4.3,
    y = 15,
    z = -5
  b.box(x, 13.163, z, 3.215, 0.326, 3.215, 0x625950, 1, 0.133)
  b.box(x, 13.366, z, 2.935, 0.106, 2.935, 0x464749)
  b.rod([x, 13.413, z], [x, 13.524, z], 1.304, iron, 28, 1.2)
  trim.rod([x, 13.513, z], [x, 13.576, z], 1.203, copper, 28, 1.194)
  b.rod([x, 13.556, z], [x, 13.867, z], 0.288, iron, 12, 0.17)
  const ring = (r: number, tilt: number, yaw: number, width: number, tint: number, ticks = false) => {
    const pt = (a: number, dist: number): P => {
      const a1 = dist * Math.cos(a),
        a2 = dist * Math.sin(a) * Math.cos(tilt)
      return [
        x + a1 * Math.cos(yaw) - a2 * Math.sin(yaw),
        y + dist * Math.sin(a) * Math.sin(tilt),
        z + a1 * Math.sin(yaw) + a2 * Math.cos(yaw),
      ]
    }
    for (let i = 0; i < 72; i++) {
      const a = (tau * i) / 72
      trim.rod(pt(a, r), pt(a + tau / 72, r), width, tint, 6, width, false)
      if (ticks) {
        const long = i % 6 === 0
        trim.rod(
          pt(a, r - width * 0.67),
          pt(a, r - width - (long ? 0.114 : 0.038)),
          long ? 0.018 : 0.009,
          gild,
          5
        )
      }
    }
  }
  ring(1.294, 0, 0, 0.059, patinated, true)
  ring(1.299, Math.PI / 2, 0, 0.058, copper, true)
  ring(1.164, Math.PI / 2, Math.PI * 0.5, 0.037, patinated)
  ring(1.002, 0.58, 0, 0.039, gild, true)
  ring(0.89, 1.18, 0.93, 0.028, copper)
  ring(0.753, 1.38, -0.2, 0.039, patinated)
  trim.rod([x, y - 0.646, z - 1.02], [x, y + 0.646, z + 1.02], 0.034, copper, 12)
  for (let i = -3; i <= 3; i++)
    trim.rod(
      [x, y + (i - 0.5) * 0.075, z],
      [x, y + (i + 0.5) * 0.075, z],
      Math.sqrt(Math.max(0.0005, 0.265 ** 2 - ((i - 0.5) * 0.075) ** 2)),
      gild,
      18,
      Math.sqrt(Math.max(0.0005, 0.265 ** 2 - ((i + 0.5) * 0.075) ** 2))
    )
  for (let i = 0; i < 4; i++) {
    const a = (tau * (i + 0.5)) / 4
    const px = x + Math.cos(a) * 1.28,
      pz = z + Math.sin(a) * 1.28
    b.rod([px, 13.445, pz], [px, 14.976, pz], 0.081, iron, 8, 0.047)
    trim.rod([px, 14.763, pz], [px, 14.942, pz], 0.111, copper, 8, 0.135)
    trim.rod([px, 13.476, pz], [px, 13.66, pz], 0.14, patinated, 8, 0.104)
  }
}
