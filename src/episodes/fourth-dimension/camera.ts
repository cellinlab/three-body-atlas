import * as T from 'three'
import { smooth } from '../../core/time.ts'
import type { Pose } from '../../core/free'
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export function probe(t: number) {
  return v(
    1.5 - 1.5 * smooth(0, 10, t) + 16 * smooth(18, 27, t) - 15 * smooth(28, 37, t),
    -1 + 1.6 * smooth(0, 13, t) + 5 * smooth(22, 31, t),
    155 -
      45 * smooth(-3, 15, t) -
      63 * smooth(12, 29, t) -
      80 * smooth(23, 34, t) -
      290 * smooth(44, 62, t)
  )
}
export const pivot = v(0, 0, 121)
// A brief change of apparent scale suggests a discontinuity along w.
export const scaleAt = (t: number) =>
  0.002 + 0.194 * smooth(17, 17.16, t) + 0.804 * smooth(24.94, 25.14, t)
export const tilt = -0.32
export const turn = (t: number) => 0.015 * t - 0.77
export const rim = (t: number) =>
  v(35 * Math.cos(turn(t)), 35 * Math.sin(turn(t)), 0).applyAxisAngle(v(0, 1), tilt)
export const radio = (t: number) => probe(t).add(v(0, 0.648, 0.36))
export function center(id: string, t: number) {
  if (id === 'skiff') return probe(t)
  if (id === 'receiver') return radio(t)
  if (id === 'facet') return pivot.clone()
  if (id === 'rim') return rim(t).multiplyScalar(scaleAt(t))
  return id === 'ring' ? v() : null
}
function pose(a: T.Vector3, b: T.Vector3, f: number, aspect: number, width = 1.12): Pose {
  const fov = T.MathUtils.radToDeg(
    2 * Math.atan(Math.tan(T.MathUtils.degToRad(f * 0.5)) * Math.max(1, width / aspect))
  )
  return { eye: a.toArray(), target: b.toArray(), fov }
}
export function focus(id: string, t: number, aspect: number) {
  const p = center(id, t) ?? v()
  if (id === 'skiff') return pose(p.clone().add(v(3.3, 1.84, 4.6)), p, 39, aspect)
  if (id === 'facet') return pose(p.clone().add(v(-8, 4, 36)), p, 48, aspect, 1.36)
  if (id === 'receiver') return pose(p.clone().add(v(0.055, 0.88, 0.34)), p, 37, aspect)
  if (id === 'rim') return pose(p.clone().add(v(-11, 5, 17)), p, 38, aspect)
  return pose(v(32, 21, 154), p, 42, aspect)
}
export const subject = (t: number) =>
  t < 8
    ? 'skiff'
    : t < 17
    ? 'facet'
    : t < 25
    ? 'ring'
    : t < 33
    ? 'skiff'
    : t < 43
    ? 'receiver'
    : t < 53
    ? 'rim'
    : 'ring'
export function director(t: number, aspect: number) {
  const p = probe(t)
  if (t < 8) {
    const u = smooth(-0.8, 9, t)
    return pose(
      p.clone().add(v(4.35 * Math.cos(1.93 * u), 1.16 + 0.64 * u, -2.8 + 9 * u)),
      p.clone().lerp(pivot, 0.009 + u * 0.024),
      47,
      aspect,
      0.84
    )
  }
  if (t < 17) {
    const u = smooth(6.5, 18, t)
    return pose(
      pivot.clone().add(v(-14 * Math.sin(4 * u), 12 - 16 * u, 31 - 24 * u)),
      pivot,
      54,
      aspect,
      0.94
    )
  }
  if (t < 25) {
    const s = smooth(17, 25, t)
    return pose(v(1 - 4 * s, -1 + s, 78 - 46 * s), v(), 43 + 6 * s, aspect)
  }
  if (t < 33) {
    const u = (t - 25) / 8
    return pose(
      p.clone().add(v(-3 + 5 * u, 1 + 2 * u, 7 + 7 * u)),
      p.clone().add(v(2 * u, 0.6, -3)),
      68 - 24 * smooth(28, 33, t),
      aspect,
      0.78
    )
  }
  if (t < 43) {
    const u = smooth(32, 45, t)
    const q = radio(t)
    return pose(q.clone().add(v(0.48 - 0.61 * u, 1.03 - 0.31 * u, 0.55 - 0.43 * u)), q, 36, aspect, 0.9)
  }
  if (t < 53) {
    const u = smooth(41, 55, t),
      r = rim(t)
    return pose(
      r.clone().add(v(-7 - 13 * u, 3 - 4 * u, 13 + 22 * u)),
      r.clone().add(v(-1, 10 - 27 * u, 2)),
      52,
      aspect,
      0.83
    )
  }
  if (t < 61) {
    const u = (t - 53) / 8
    return pose(v(-107 + 169 * u, 24 - 52 * u, 98 + 23 * u), v(), 47, aspect)
  }
  const u = smooth(60, 74, t)
  return pose(v(69 + 30 * u, -32 + 95 * u, 151 + 134 * u), v(), 42, aspect)
}
