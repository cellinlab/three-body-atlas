import * as T from 'three'

// All pieces are authored in metres. A single indexed geometry per joint
// keeps the number of draw calls independent of the number of operators.
export type Point = [number, number, number]
export type Ring = [number, number, number, number?, number?]
export const { sin, cos, PI } = Math
export const tau = 2 * PI
export const ink = 0x171a1d,
  leather = 0x46281d,
  braid = 0x83552d,
  bronze = 0xcba46c,
  lapis = 0x35373a
export const hair = 0x211b1a,
  red = 0x95372a,
  wine = 0x671e1b,
  flax = 0xb8a68a
const tint = new T.Color()
const X = new T.Vector3(1, 0, 0)
const Y = new T.Vector3(0, 1, 0)

export class Tailor {
  private points: number[] = []
  private face: number[] = []
  private colors: number[] = []
  private panels: number[] = []

  vertex([x, y, z]: Point, tone: number, brightness = 1) {
    tint.setHex(tone).multiplyScalar(brightness)
    this.colors.push(tint.r, tint.g, tint.b)
    this.panels.push(-1, -1)
    return this.points.push(x, y, z) / 3 - 1
  }

  tri(a: Point, b: Point, c: Point, tone: number, light = 1) {
    const i = this.vertex(a, tone, light)
    this.vertex(b, tone, light)
    this.vertex(c, tone, light)
    this.face.push(i, i + 1, i + 2)
  }

  // Counterclockwise corners from outside.
  quad(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    tone: number,
    va = 1,
    vb = va,
    vc = vb,
    vd = vc,
    panel = false
  ) {
    const i = this.vertex(a, tone, va)
    this.vertex(b, tone, vb)
    this.vertex(c, tone, vc)
    this.vertex(d, tone, vd)
    if (panel) this.panels.splice(i * 2, 8, 0, 0, 0, 1, 1, 1, 1, 0)
    this.face.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  connect(bottom: number[], top: number[]) {
    const n = bottom.length
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n
      this.face.push(bottom[i], top[i], bottom[next], bottom[next], top[i], top[next])
    }
  }

  // [height, radius X, radius Z, centre X, centre Z].
  loft(
    rows: Ring[],
    sides: number,
    tone: number,
    caps = true,
    modify?: (p: Point, angle: number, row: number) => number
  ) {
    let last: number[] = []
    rows.forEach(([y, rx, rz, x = 0, z = 0], j) => {
      const row: number[] = []
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides
        const p: Point = [x + rx * sin(a), y, z - rz * cos(a)]
        row.push(this.vertex(p, tone, modify?.(p, a, j) ?? 1))
      }
      if (j) this.connect(last, row)
      if (caps && (j === 0 || j === rows.length - 1)) {
        const c = this.vertex([x, y, z], tone)
        for (let i = 0; i < sides; i++) {
          const next = (i + 1) % sides
          if (!j) this.face.push(c, row[i], row[next])
          else this.face.push(c, row[next], row[i])
        }
      }
      last = row
    })
  }

  oval([x, y, z]: Point, [w, h, d]: Point, tone: number, sides = 7, bands = 4) {
    const rows: Ring[] = []
    for (let i = 0; i <= bands; i++) {
      const a = PI * (i / bands - 0.5)
      rows.push([y + h * sin(a), w * Math.max(0.075, cos(a)), d * Math.max(0.075, cos(a)), x, z])
    }
    this.loft(rows, sides, tone)
  }

  cord(a: Point, b: Point, r: number, tone: number, sides = 5, end = r) {
    const y = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const z = new T.Vector3().crossVectors(Math.abs(y.x) < 0.7 ? X : Y, y).normalize()
    const x = new T.Vector3().crossVectors(y, z)
    const first: number[] = [],
      second: number[] = []
    for (let i = 0; i < sides; i++) {
      const angle = (tau * i) / sides
      const v = x.clone().multiplyScalar(sin(angle)).addScaledVector(z, -cos(angle))
      first.push(this.vertex([a[0] + v.x * r, a[1] + v.y * r, a[2] + v.z * r], tone))
      second.push(this.vertex([b[0] + v.x * end, b[1] + v.y * end, b[2] + v.z * end], tone))
    }
    this.connect(first, second)
    for (let i = 1; i < sides - 1; i++)
      this.face.push(first[0], first[i], first[i + 1], second[0], second[i + 1], second[i])
  }

  build() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('plate', new T.Float32BufferAttribute(this.panels, 2))
    geometry.setIndex(this.face)
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }
}
