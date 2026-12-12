import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Vector3 } from 'three'

export type V = [number, number, number]
// [spine station, lateral and transverse radii, transverse and lateral offsets]
export type Section = [number, number, number, number?, number?]
const tau = Math.PI * 2

// Build surfaces in the local coordinates of each moving part. Cross sections
// share normals for muscle and cloth. Harness and scale edges remain sharp.
export class Surface {
  positions: number[] = []
  colours: number[] = []
  triangles: number[] = []
  vertex(v: V, colour: Color, k = 1) {
    this.positions.push(...v)
    this.colours.push(colour.r * k, colour.g * k, colour.b * k)
  }
  join(offset: number, n: number, layers: number) {
    for (let i = 0; i < layers - 1; i++)
      for (let j = 0; j < n; j++) {
        const a = offset + i * n + j,
          b = offset + i * n + ((j + 1) % n)
        this.triangles.push(a, b, b + n, a, b + n, a + n)
      }
  }
  // Longitudinal sections or vertical sections, in increasing station order.
  loft(hex: number, sections: Section[], n = 12, vertical = false) {
    const colour = new Color(hex)
    const offset = this.positions.length / 3
    sections.forEach(([s, w, h, d = 0, x = 0], i) => {
      for (let j = 0; j < n; j++) {
        const angle = (tau * j) / n
        const a = Math.cos(angle),
          b = Math.sin(angle)
        const point: V = vertical ? [x + w * a, s, d - h * b] : [x + w * a, d + h * b, s]
        const factor = vertical ? 0.78 + (0.23 * i) / (sections.length - 1) : 0.83 + 0.22 * b
        this.vertex(point, colour, factor)
      }
    })
    this.join(offset, n, sections.length)
    for (let j = 1; j < n - 1; j++) {
      const end = offset + (sections.length - 1) * n
      this.triangles.push(offset, offset + j + 1, offset + j, end, end + j, end + j + 1)
    }
  }
  blob(hex: number, center: V, radii: V, pitch = 0, n = 10, k = 6) {
    const colour = new Color(hex)
    const offset = this.positions.length / 3
    const [w, h, l] = radii,
      [x, y, z] = center,
      c = Math.cos(pitch),
      s = Math.sin(pitch)
    for (let i = 0; i <= k; i++) {
      const theta = Math.PI * (i / k - 0.5)
      const a = Math.max(0.001, Math.cos(theta)),
        b = Math.sin(theta)
      for (let j = 0; j < n; j++) {
        const u = Math.cos((j * tau) / n) * a,
          v = Math.sin((j * tau) / n) * a
        this.vertex(
          [x + w * u, y + h * b * c + l * v * s, z + h * b * s - l * v * c],
          colour,
          0.85 + 0.17 * b
        )
      }
    }
    this.join(offset, n, k + 1)
  }
  rod(hex: number, a: V, b: V, r: number, r2 = r, n = 6) {
    const d = new Vector3(...b).sub(new Vector3(...a)).normalize()
    const side = new Vector3(1, 0, 0)
    if (Math.abs(d.x) > 0.9) side.set(0, 1, 0)
    const v = side.clone().cross(d).normalize(),
      u = d.clone().cross(v)
    const colour = new Color(hex)
    const offset = this.positions.length / 3
    for (const [pos, radius] of [
      [a, r],
      [b, r2],
    ] as const)
      for (let j = 0; j < n; j++) {
        const angle = (tau * j) / n
        const vec = v
          .clone()
          .multiplyScalar(Math.cos(angle) * radius)
          .addScaledVector(u, Math.sin(angle) * radius)
        this.vertex([pos[0] + vec.x, pos[1] + vec.y, pos[2] + vec.z], colour)
      }
    this.join(offset, n, 2)
    for (let j = 1; j < n - 1; j++)
      this.triangles.push(
        offset,
        offset + j + 1,
        offset + j,
        offset + n,
        offset + n + j,
        offset + n + j + 1
      )
  }
  cord(hex: number, path: V[], radius: number, tip = radius, n = 5) {
    for (let i = 1; i < path.length; i++) {
      this.rod(
        hex,
        path[i - 1],
        path[i],
        MathUtils.lerp(radius, tip, (i - 1) / (path.length - 1)),
        MathUtils.lerp(radius, tip, i / (path.length - 1)),
        n
      )
    }
  }
  panel(hex: number, a: V, b: V, c: V, d: V) {
    const i = this.positions.length / 3,
      colour = new Color(hex)
    this.vertex(a, colour, 0.85)
    this.vertex(b, colour, 0.85)
    this.vertex(c, colour, 1.04)
    this.vertex(d, colour, 1.04)
    this.triangles.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colours, 3))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
    return g
  }
}

export const hide = 0x85452e,
  dusk = 0x592514,
  fetlock = 0x38201b,
  mane = 0x251c19,
  ink = 0x151517
export const red = 0xa32b18,
  saffron = 0xc44e22,
  bronze = 0xb78347,
  leather = 0x45281b,
  trim = 0xdbb378
