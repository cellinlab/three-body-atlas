import * as T from 'three'
import { smooth, randomSource } from '../../core/time.ts'
import type { Pose } from '../../core/free'
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const axis = v(0, 0, 1)
export const spin = (t: number) => Math.sqrt(9.81 / 4000) * (t - 5)
export const street = (t: number) => v(0, -3.915, 18 - t * 0.082).applyAxisAngle(axis, spin(t))
export const sun = v(0, 0, 10)
export const europa = (t: number) => v((t - 49.7) * 120, 155, -299)
export const moonRadius = 200
export const jupiter = v(-825, 440, -2090)
export const radius = 1450
export const entries = [v(), v(50, 0, -7), v(-50, -5, -9), v(92, -7, -14)]
const r = randomSource(20261212)
for (let i = 4; i < 26; i++) {
  const row = Math.floor(i / 4)
  entries.push(v(((i % 4) - 1.42) * 68 + 12 * r(), -row * 20 + 9 * (r() - 0.5), -row * 78 - 18 * r()))
}
export const center = (id: string, t: number) => {
  if (id === 'street') return street(t)
  if (id === 'axis') return sun.clone()
  if (id === 'asia') return v()
  if (id === 'europa') return europa(t)
  if (id === 'cluster') return v(0, -32, -117)
  const index = Number(id.split(':')[1])
  if (id.startsWith('station:') && entries[index]) return entries[index].clone()
  return null
}
function shot(a: T.Vector3, b: T.Vector3, f: number, aspect: number, width = 1.1): Pose {
  return {
    eye: a.toArray(),
    target: b.toArray(),
    fov: T.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(T.MathUtils.degToRad(f * 0.5)) * Math.max(1, width / aspect))
    ),
  }
}
export const subject = (t: number) =>
  t < 17
    ? 'street'
    : t < 35
    ? 'axis'
    : t < 43
    ? 'asia'
    : t < 55
    ? 'europa'
    : t < 63
    ? 'station:1'
    : 'cluster'
export function focus(id: string, t: number, aspect: number) {
  const p = center(id, t) ?? v()
  if (id === 'axis') return shot(v(1, -1, 21), v(), 76, aspect, 0.78)
  if (id === 'street') return shot(p.clone().add(v(0, 0, 0.51)), p, 68, aspect, 0.88)
  if (id === 'asia') return shot(v(40, 9, 35), p, 48, aspect, 1.22)
  if (id === 'cluster') return shot(v(152, 111, 168), p, 53, aspect, 1.02)
  if (id === 'europa') return shot(p.clone().add(v(-84, 43, 595)), p, 51, aspect, 1.05)
  return shot(p.clone().add(v(29, 13, 18)), p, 53, aspect, 1.12)
}
export function director(t: number, aspect: number) {
  const inside = (a: T.Vector3, b: T.Vector3, f: number, w: number) =>
    shot(a.applyAxisAngle(axis, spin(t)), b.applyAxisAngle(axis, spin(t)), f, aspect, w)
  if (t < 9) {
    const s = smooth(1, 10, t)
    return inside(
      v(0.007 * Math.sin(t * 0.5), -3.963 + 0.22 * s, 18.85 - 0.093 * t),
      v(0.017, -3.91 + 1.16 * s, 17.84 - 0.093 * t),
      71,
      0.8
    )
  }
  if (t < 17) {
    const s = smooth(8, 18, t)
    return inside(
      v(0.12 + 1.6 * s, -3.6 + 1.28 * s, 15 - 5 * s),
      v(-4.25 + 4.75 * s, -2.82 + 5.88 * s, 10 - 1.2 * s),
      78,
      0.81
    )
  }
  if (t < 25) {
    const s = smooth(16, 26, t)
    return inside(
      v(1.14 - 2.2 * s, -3.12 + 0.6 * s, 21.7 - 8 * s),
      v(0.42 - 1.42 * s, -0.32 - 0.71 * s, 11 - 3 * s),
      55,
      0.85
    )
  }
  if (t < 35) {
    const u = smooth(24, 36, t)
    return inside(v(-1 + 1.43 * u, -2.4 + 2 * u, 20 - 17 * u), v(0.28, -0.14, -9), 73, 0.76)
  }
  if (t < 43) {
    const s = smooth(34, 46, t)
    return shot(v(6 + 38 * s, 3 + 12 * s, 29 + 8 * s), v(0.3, -1.7, 18 - 22 * s), 52, aspect, 1.17)
  }
  if (t < 55) {
    const s = smooth(42, 56, t)
    return shot(v(12 - 35 * s, -11 + 5 * s, 36 + 12 * s), v(0, 9 + 6 * s, -11), 61, aspect, 0.96)
  }
  if (t < 63) {
    const s = smooth(54, 64, t)
    return shot(v(29 + 48 * s, 10 - 19 * s, 12 + 16 * s), v(49, -1, -7), 56, aspect, 1.08)
  }
  const s = smooth(62, 75, t)
  return shot(
    v(31 + 125 * s, 15 + 111 * s, 52 + 108 * s),
    v(0, -4 - 26 * s, -21 - 104 * s),
    54,
    aspect,
    1.22
  )
}
