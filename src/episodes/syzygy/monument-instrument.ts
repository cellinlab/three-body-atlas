import * as T from 'three'
import { Works, tau, type P } from '../human-computer/architecture-mesh.ts'
import { rise, drift } from './physics.ts'
import { smooth } from '../../core/time.ts'

const gold = 0xefbc62,
  copper = 0xbb7134,
  jade = 0x428579,
  dark = 0x253e3c,
  bronze = 0x74603a
const { sin, cos, PI } = Math

export function relic(t: number) {
  const h = rise(t, 19)
  return drift(h).add(new T.Vector3(0.048 * h, 28, 2.8))
}

// Build a band from a chamfered profile, with engraved ticks on both its
// face and outer edge. A pair of fine brass wires bind each casting.
function band(
  b: Works,
  r: number,
  width: number,
  depth: number,
  color: number,
  tilt: number,
  yaw: number,
  divisions: number,
  offset = 0
) {
  const point = (a: number, u = 0, v = 0): P => {
    const x = cos(a) * (r + u)
    const y = sin(a) * (r + u) * sin(tilt) + v * cos(tilt)
    const z = sin(a) * (r + u) * cos(tilt) - v * sin(tilt)
    return [x * cos(yaw) - z * sin(yaw), y, z * cos(yaw) + x * sin(yaw)]
  }
  const w = width * 0.5,
    d = depth * 0.5,
    bevel = Math.min(w, d) * 0.19
  const profile = [
    [-w + bevel, d],
    [w - bevel, d],
    [w, d - bevel],
    [w, -d + bevel],
    [w - bevel, -d],
    [-w + bevel, -d],
    [-w, -d + bevel],
    [-w, d - bevel],
  ]
  const n = divisions || 96
  for (let i = 0; i < n; i++) {
    const a = offset + (tau * i) / n,
      e = a + tau / n
    for (let j = 0; j < 8; j++) {
      const [x, y] = profile[j],
        [u, v] = profile[(j + 1) % 8]
      b.face(point(a, x, y), point(e, x, y), point(e, u, v), point(a, u, v), j % 2 ? copper : color)
    }
    if (!divisions) continue
    const major = i % 12 === 0,
      medium = i % 3 === 0
    const tick = major ? 0.92 : medium ? 0.63 : 0.34
    const delta = (major ? 0.018 : medium ? 0.009 : 0.005) / r
    for (const s of [-1, 1]) {
      const out = w * 0.82,
        inner = out - 1.58 * w * tick
      const at = (ang: number, x: number) => point(a + s * ang, x, (d + 0.0018) * s)
      b.face(at(-delta, inner), at(delta, inner), at(delta, out), at(-delta, out), gold)
    }
    const z = d * 0.78
    b.face(
      point(a - delta, w + 0.0018, -z),
      point(a + delta, w + 0.0018, -z),
      point(a + delta, w + 0.0018, -z + 2 * z * tick),
      point(a - delta, w + 0.0018, -z + 2 * z * tick),
      gold
    )
    if (major) {
      const u = r > 3 ? 0.1 : 0.055
      b.rod(point(a, -w + 0.008), point(a, -w - u), 0.027, gold, 7, 0.01)
      b.rod(point(a, w - 0.005), point(a, w + 0.031), 0.059, bronze, 8, 0.046)
      b.rod(point(a, w + 0.03), point(a, w + 0.036), 0.034, gold, 8)
    }
  }
}

function pearl(b: Works, center: P, r: number, color: number, n = 10) {
  const [x, y, z] = center
  const step = PI / n
  for (let i = 0; i < n; i++) {
    const a = i * step - PI / 2,
      m = a + step
    b.rod(
      [x, y + r * sin(a), z],
      [x, y + r * sin(m), z],
      Math.max(0.001, r * cos(a)),
      color,
      2 * n,
      Math.max(0.001, r * cos(m)),
      false
    )
  }
}

// The equatorial plane and sight tube can turn within the meridian ring.
function orbitFrame() {
  const b = new Works()
  band(b, 3.36, 0.254, 0.19, jade, 0, 0, 288)
  band(b, 3.36, 0.24, 0.154, copper, PI * 0.5, 0.03, 288)
  band(b, 3.086, 0.153, 0.14, dark, PI * 0.5, PI * 0.5, 144)
  for (const sign of [-1, 1]) {
    const x = sign * 3.36
    b.rod([x, 0, -0.16], [x, 0, 0.16], 0.195, dark, 16, 0.195)
    b.rod([x, 0, -0.19], [x, 0, 0.19], 0.151, gold, 16)
    b.rod([x, 0, -0.223], [x, 0, 0.223], 0.1, copper, 8)
    pearl(b, [x, 0, 0.235], 0.069, gold)
    // Compass rose on the horizon circle.
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5,
        q = (r: number, h: number, z: number): P => [
          r * cos(a) - z * sin(a),
          h * sign,
          r * sin(a) + z * cos(a),
        ]
      b.rod(q(3.29, 0.087, 0), q(3.29, 0.199, 0), 0.11, dark, 12, 0.09)
      b.rod(q(3.29, 0.198, 0), q(3.29, 0.255, 0), 0.085, gold, 8, 0.014)
      for (const s of [-1, 1])
        b.rod(q(3.304, 0.108, s * 0.053), q(3.27, 0.109, s * 0.217), 0.05, copper, 6, 0.008)
    }
  }
  return b.geometry()
}

function globe() {
  const b = new Works()
  band(b, 2.77, 0.176, 0.116, gold, 0.64, -0.12, 216)
  band(b, 2.54, 0.123, 0.124, jade, 1.18, -0.56, 144)
  band(b, 2.27, 0.155, 0.145, bronze, 1.66, 1.14, 144)
  band(b, 1.94, 0.118, 0.135, copper, 2.11, 0.34, 72)
  band(b, 1.65, 0.066, 0.095, gold, 0.42, 0.79, 0)
  pearl(b, [0, 0, 0], 0.428, gold, 20)
  const point = (r: number): P => [0, 0.5 * r, 0.866 * r]
  b.rod(point(-3.16), point(3.16), 0.054, dark, 12)
  for (const side of [-1, 1]) {
    for (const [d, l, r, c] of [
      [0.39, 0.12, 0.129, copper],
      [0.48, 0.243, 0.089, jade],
      [0.71, 0.051, 0.098, gold],
      [2.48, 0.23, 0.119, copper],
      [2.62, 0.48, 0.077, jade],
      [2.74, 0.099, 0.14, gold],
      [3.01, 0.184, 0.118, bronze],
      [3.17, 0.055, 0.15, gold],
    ]) {
      b.rod(point(d * side), point((d + l) * side), r, c, 16)
    }
    pearl(b, point(3.21 * side), 0.125, copper)
    for (let i = 0; i < 3; i++) {
      const height = side * (i + 0.65) * 0.094
      const r = Math.sqrt(0.43 ** 2 - height ** 2)
      b.rod([0, height - 0.009, 0], [0, height + 0.009, 0], r, jade, 36)
    }
    // Slender tubular sights, open at the eye.
    const at = (d: number): P => [0.86 * d, 0.19 * d, -0.473 * d]
    b.rod(at(0.375 * side), at(2.67 * side), 0.076, jade, 14, 0.106, false)
    b.rod(at(2.62 * side), at(2.75 * side), 0.127, gold, 16, 0.122, false)
    b.rod(at(2.68 * side), at(2.7 * side), 0.118, 0x141916, 16)
    pearl(b, at(1.97 * side), 0.146, copper)
    for (const r of [0.58, 0.76, 1.49, 1.53, 2.39])
      b.rod(at(r * side), at((r + 0.032) * side), 0.114, copper, 10)
  }
  return b.geometry()
}

// Four curved, ribbed supports. The armillary itself disengages from these
// saddles first and is already clear by the time it begins to turn.
export function cradle() {
  const b = new Works()
  const center = (h: number): P => [0, h, 0]
  for (const [h, y, r, s, c] of [
    [0, 0.18, 3.98, 3.92, dark],
    [0.18, 0.23, 3.94, 3.94, gold],
    [0.23, 0.42, 3.85, 3.69, jade],
    [0.42, 0.491, 3.68, 3.68, copper],
    [0.49, 0.54, 3.51, 3.43, bronze],
    [0.54, 0.65, 1.02, 1.07, jade],
    [0.65, 0.77, 1.17, 1.13, copper],
    [0.77, 1.13, 0.82, 0.6, dark],
    [1.13, 1.28, 0.67, 0.73, gold],
    [1.28, 1.43, 0.58, 0.49, jade],
    [1.43, 1.54, 0.55, 0.51, copper],
  ]) {
    b.rod(center(h), center(y), r, c, 72, s)
  }
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72
    const v = (r: number, h: number): P => [r * cos(a), h, r * sin(a)]
    b.rod(v(3.1, 0.54), v(3.1, 0.585), 0.061, copper, 7, 0.039)
    b.rod(v(1.25, 0.545), v(i % 3 === 0 ? 2.61 : 2.07, 0.545), 0.019, gold, 5, 0.008)
  }
  for (let i = 0; i < 4; i++) {
    const a = (tau * (i + 0.5)) / 4
    const p = (r: number, h: number, d = 0): P => [r * cos(a) - d * sin(a), h, r * sin(a) + d * cos(a)]
    b.rod(p(2.41, 0.54), p(2.41, 0.72), 0.59, dark, 12, 0.49)
    b.rod(p(2.41, 0.71), p(2.41, 0.81), 0.512, copper, 12, 0.53)
    b.rod(p(2.41, 0.8), p(2.41, 1.18), 0.421, jade, 12, 0.27)
    b.rod(p(2.41, 1.17), p(2.41, 1.24), 0.378, gold, 12, 0.38)
    const post = (u: number, side: number) =>
      p(2.41 + u * 0.94 - 0.162 * sin(2 * PI * u), 1.235 + 3.45 * u, side)
    let start = post(0, 0)
    for (let j = 0; j < 24; j++) {
      const u = (j + 1) / 24,
        end = post(u, 0)
      b.rod(start, end, 0.242 - 0.063 * u, j % 6 === 0 ? copper : jade, 10, 0.244 - 0.063 * u)
      for (const side of [-1, 1])
        b.rod(
          post(u - 1 / 24, side * (0.222 - 0.066 * u)),
          post(u, side * (0.222 - 0.066 * u)),
          0.026,
          bronze,
          5
        )
      start = end
    }
    for (const s of [-1, 1]) {
      b.rod(p(3.22, 3.96), p(3.32, 4.79, s * 0.53), 0.129, bronze, 8, 0.053)
      b.rod(p(3.32, 4.78, s * 0.53), p(3.32, 4.872, s * 0.53), 0.095, gold, 8)
    }
    b.rod(p(3.35, 4.52), p(3.35, 4.64), 0.27, dark, 10, 0.22)
    b.rod(p(3.35, 4.63), p(3.35, 4.856), 0.216, copper, 10, 0.322)
    b.rod(p(3.35, 4.855), p(3.35, 4.907), 0.35, gold, 10)
  }
  return b.geometry()
}

export function armillary(material: T.Material) {
  const cage = new T.Mesh(orbitFrame(), material)
  const body = new T.Mesh(globe(), material)
  cage.castShadow = cage.receiveShadow = body.castShadow = body.receiveShadow = true
  cage.add(body)
  body.name = cage.name = '赤道浑仪'
  return {
    cage,
    update(t: number) {
      cage.position.copy(relic(t))
      const d = Math.max(0, t - 21.8)
      const sweep = d * smooth(0, 6, d)
      cage.rotation.set(-sweep * 0.126, sweep * 0.146, -sweep * 0.083)
      body.rotation.set(0.018 * t, 0.21 + sweep * 0.071, -0.05 + 0.077 * sweep)
    },
  }
}
