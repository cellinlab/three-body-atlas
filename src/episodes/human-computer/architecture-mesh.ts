import * as T from 'three'

export type P = [number, number, number]
export const tau = Math.PI * 2
const V = T.Vector3
const color = new T.Color()
const up = new V(0, 1, 0)
const across = new V(1, 0, 0)

// Flat faces, linear vertex colours and metre-scaled UVs all go into a shared
// indexed buffer. In particular a tier of brickwork is only one draw call.
export class Works {
  private points: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private uv: number[] = []
  private seed = 883
  rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  face(a: P, b: P, c: P, d: P | null, tint: number, value = 1) {
    const i = this.points.length / 3
    const k = color.setHex(tint).multiplyScalar(value)
    const u = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.71
    const q = d ?? c
    const v = Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) * 0.71
    const x = (i % 73) * 0.731,
      y = (i % 43) * 0.338
    this.points.push(...a, ...b, ...c)
    this.uv.push(x, y, x + u, y, x + u, y + v)
    this.colors.push(k.r, k.g, k.b, k.r, k.g, k.b, k.r, k.g, k.b)
    this.indices.push(i, i + 1, i + 2)
    if (d) {
      this.points.push(...d)
      this.uv.push(x, y + v)
      this.colors.push(k.r, k.g, k.b)
      this.indices.push(i, i + 2, i + 3)
    }
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    value = 1,
    taper = 0
  ) {
    const L = x - w / 2,
      R = x + w / 2,
      F = z + d / 2,
      B = z - d / 2,
      D = y - h / 2,
      U = y + h / 2
    const a: P = [L, D, F],
      b: P = [R, D, F],
      c: P = [R, D, B],
      e: P = [L, D, B]
    const g: P = [L + taper, U, F - taper],
      i: P = [R - taper, U, F - taper],
      j: P = [R - taper, U, B + taper],
      k: P = [L + taper, U, B + taper]
    this.face(a, b, i, g, tint, value)
    this.face(b, c, j, i, tint, value)
    this.face(c, e, k, j, tint, value)
    this.face(e, a, g, k, tint, value)
    this.face(g, i, j, k, tint, value * 1.06)
    this.face(e, c, b, a, tint, value * 0.61)
  }

  rod(a: P, b: P, r: number, paint: number, n = 6, r2 = r, cap = true, value = 1) {
    const start = new V(...a),
      end = new V(...b)
    const axis = end.clone().sub(start).normalize()
    const u = new V().crossVectors(axis, Math.abs(axis.y) > 0.9 ? across : up).normalize()
    const v = new V().crossVectors(axis, u).normalize()
    const point = (angle: number, center: T.Vector3, radius: number): P =>
      center
        .clone()
        .addScaledVector(u, radius * Math.cos(angle))
        .addScaledVector(v, radius * Math.sin(angle))
        .toArray()
    let x = point(0, start, r),
      y = point(0, end, r2)
    for (let k = 1; k <= n; k++) {
      const s = point((k * tau) / n, start, r)
      const t = point((k * tau) / n, end, r2)
      this.face(x, s, t, y, paint, value)
      if (cap) {
        this.face(a, s, x, null, paint, 0.85 * value)
        this.face(b, y, t, null, paint, value)
      }
      x = s
      y = t
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

// Periodic value noise, mineral flecks and faint horizontal tamping marks.
// Stored as a linear texture, reused on the walls and lacquered wood.
export function patina() {
  const size = 384
  const pixels = new Uint8Array(size * size * 4)
  let seed = 3902
  const sample = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const fields = [6, 12, 24, 48, 96].map((n) => {
    const values = Float32Array.from({ length: n * n }, sample)
    const get = (x: number, y: number) => values[(x % n) + n * (y % n)]
    return (u: number, v: number) => {
      const x = u * n,
        y = v * n
      const ix = Math.floor(x),
        iy = Math.floor(y)
      const dx = x - ix,
        dy = y - iy
      return (
        (1 - dy) * ((1 - dx) * get(ix, iy) + dx * get(ix + 1, iy)) +
        dy * ((1 - dx) * get(ix, iy + 1) + dx * get(ix + 1, iy + 1))
      )
    }
  })
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size
      const m = fields[0](u, v)
      const dep = fields[1](u, v) * 0.6 + fields[2](u, v) * 0.4
      const streaks = fields[1](u, 12 * v)
      const grit = fields[3](u, v) * 0.5 + fields[4](u, v) * 0.5
      const shade = Math.min(
        255,
        91 + 40 * m + 40 * dep + 36 * streaks + 49 * grit + 59 * sample() - (sample() < 0.019 ? 55 : 0)
      )
      const i = 4 * (y * size + x)
      pixels[i] = shade
      pixels[i + 1] = shade * 0.99
      pixels[i + 2] = shade * 0.955
      pixels[i + 3] = 255
    }
  const map = new T.DataTexture(pixels, size, size)
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
