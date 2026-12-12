import { Vector3, Euler } from 'three'
import { clamp, smooth } from '../../core/time.ts'
import type { Pose } from '../../core/free'

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export function track(t: number) {
  // Coast into a long bend, then brake to zero over twelve seconds.
  const d = clamp(t - 46, 0, 12)
  const z = 5.8 * (Math.min(t, 46) - 27 + d - (d * d) / 24)
  const bank = smooth(33, 56, t)
  const x = 58 * bank
  const yaw = 0.53 * smooth(32, 48, t) - 0.067 * smooth(48, 58, t)
  return { x, z, yaw }
}
export function offset(k: number, t: number) {
  const a = smooth(32.8 + 0.13 * (30 - k), 52 + 0.18 * (30 - k), t)
  const b = smooth(50 - k * 0.12, 62 - k * 0.1, t)
  const q = Math.max(k, 0)
  const shift =
    -b * (q * 1.21 + Math.sin(k * 0.79) * 7) +
    a * (-0.48 * q + 6.2 * Math.sin(k * 0.53) + 2.4 * Math.sin(k * 2.1))
  return {
    p: V(shift, 0.082 * a * q - b * q * 0.46, a * (Math.sin(k * 0.43) * 7 - 0.62 * q + b * q * 1.52)),
    r: new Euler(
      a * 0.0007 * q + b * 0.001 * q,
      a * (-0.012 * q + 0.059 * Math.sin(0.93 * k)) - b * Math.sin(k * 0.38) * 0.205,
      a * (0.004 * q + 0.033 * Math.cos(0.68 * k)) + b * 0.018 * q
    ),
  }
}
export const stops = [
  { id: 'ship', name: '全船', k: 0, v: V(0, 9), eye: V(215, 112, 175), lens: 46 },
  { id: 'bow', name: '船艏', k: 7, v: V(8, 7.5, 88), eye: V(31, 1, 22), lens: 41 },
  { id: 'bridge', name: '驾驶台', k: 22, v: V(0, 22.5, -43), eye: V(24, 6, 31), lens: 42 },
  { id: 'dish', name: '天线', k: 13, v: V(1, 19, 24), eye: V(-13, 8, 14), lens: 49 },
  { id: 'stack', name: '烟囱', k: 20, v: V(0, 20, -81), eye: V(21, 7, -22), lens: 43 },
]
export const point = (id: string) => stops.find((s) => s.id === id)
export function global(k: number, v: Vector3, t: number) {
  const { x, z, yaw } = track(t),
    { p, r } = offset(k, t)
  return v.clone().applyEuler(r).add(p).applyAxisAngle(V(0, 1), yaw).add(V(x, 0, z))
}
export function position(id: string, t: number) {
  const m = point(id)
  return m ? global(m.k, m.v, t) : null
}
function shot(eye: Vector3, aim: Vector3, fov: number, aspect: number, fit = 1.25): Pose {
  return {
    eye: eye.toArray(),
    target: aim.toArray(),
    fov: (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, fit / aspect)) * 360) / Math.PI,
  }
}
export function focus(id: string, t: number, aspect: number) {
  const s = point(id) ?? stops[0],
    aim = global(s.k, s.v, t)
  const p = s.eye.clone().applyAxisAngle(V(0, 1), track(t).yaw)
  if (s.id === 'ship') {
    // Stay over the canal on the approach, away from the treeline.
    p.x = -Math.abs(p.x) * 0.46
    p.y *= 1.62
    p.z = 211
  }
  return shot(p.add(aim), aim, s.lens, aspect)
}
export function subject(t: number) {
  return t < 8
    ? 'ship'
    : t < 16
    ? 'bow'
    : t < 24
    ? 'dish'
    : t < 33
    ? 'bridge'
    : t < 41
    ? 'stack'
    : t < 51
    ? 'bridge'
    : 'ship'
}
export function director(t: number, aspect: number): Pose {
  const { x, z } = track(t)
  const at = (id: string) => position(id, t)!
  if (t < 8) {
    const s = smooth(-2, 11, t)
    return shot(V(68 - 31 * s, 82 - 50 * s, z + 266 - 94 * s), V(x, 7, z + 20), 46, aspect, 1)
  }
  if (t < 16) {
    const s = (t - 8) / 8
    return shot(
      V(14 + 17 * s, 2.5 + 4.5 * s, z + 130 - 54 * s),
      V(6 + 5 * s, 7.3, z + 97 - 21 * s),
      46,
      aspect,
      0.93
    )
  }
  if (t < 24) {
    const s = (t - 16) / 8
    return shot(
      V(11.65 - 1.5 * s, 13 + 15 * s, z + 77 - 66 * s),
      V(0, 17 + 5 * s, z + 37 - 27 * s - 53 * smooth(0.51, 1, s)),
      54,
      aspect,
      1.1
    )
  }
  if (t < 33)
    return shot(V(83, 10 + (t - 24) * 0.63, -48), at('bridge').lerp(at('stack'), 0.21), 36, aspect)
  if (t < 41) {
    const a = at('stack'),
      s = (t - 33) / 8
    return shot(a.clone().add(V(-18 - 14 * s, 3 - 5 * s, -14 + 22 * s)), a, 40, aspect)
  }
  if (t < 51) {
    const a = at('bridge'),
      s = (t - 41) / 10
    return shot(
      a.clone().add(V(-43 - 23 * s, 9 - 18 * s, 17 + 65 * s)),
      a.clone().add(V(0, -4, 7 * s)),
      44,
      aspect,
      1.1
    )
  }
  if (t < 61) {
    const s = (t - 51) / 10
    return shot(
      V(76 - 67 * s, 3.4 + 26 * s, 283),
      at('bow').lerp(at('ship'), 0.67 * s),
      39 + 9 * s,
      aspect
    )
  }
  const s = (t - 61) / 11
  return shot(V(-54 + 63 * s, 206 + 225 * s, 335 - 143 * s), V(36, 4, 142 - 41 * s), 47, aspect, 1)
}
