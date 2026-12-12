import { Vector3 } from 'three'
import { smooth } from '../../core/time.ts'
import type { Pose } from '../../core/free'
import { courierPosition } from './couriers.ts'
import { cx, cz, columns, exampleX, exampleZ, gateIndex, gateKey, landing } from './logic.ts'
type XYZ = [number, number, number]
const v = (...a: XYZ) => new Vector3(...a)
const at = (target: Vector3, eye: Vector3, fov: number): Pose => ({
  eye: eye.toArray(),
  target: target.toArray(),
  fov,
})
const wide = (aspect: number) => Math.max(1, 1.29 / aspect)
export const points = [
  { id: 'tower', name: '观象台' },
  { id: 'demo', name: '三人门' },
  { id: 'rider', name: '总线' },
  { id: 'field', name: '旗阵' },
  { id: 'whole', name: '全景' },
]
export function center(id: string, t: number) {
  const i = gateIndex(id)
  if (i >= 0) return v(cx(i % columns), 1.38, cz(Math.floor(i / columns)))
  switch (id) {
    case 'demo':
      return v(exampleX, 1.44, exampleZ)
    case 'rider':
      return courierPosition(t).add(v(0, 1.39, -0.28))
    case 'tower':
      return v(0, 12, 0)
    case 'drum':
      return v(-4.4, 15.05, -5.2)
    case 'field':
      return v(-85, 1.4, -44)
    case 'whole':
      return v(0, 0, 0)
    default:
      return null
  }
}
export function focus(id: string, t: number, aspect: number) {
  const c = center(id, t) ?? v(0, 0, 0)
  const k = wide(aspect)
  let delta = v(-0.73, 3.04, -2.78),
    fov = 48
  if (id === 'tower') delta = v(-26, 11, -42)
  if (id === 'drum') delta = v(3.1, 1.07, -3.9)
  if (id === 'demo') delta = v(-0.12, 1.85, -5.58)
  if (id === 'rider') delta = v(-4.36, 1.18, -3.43)
  if (id === 'field') delta = v(12.6, 8.4, 21)
  if (id === 'whole') {
    delta = v(0, 7640, 2710)
    fov = 61
    c.z = 625
  }
  return at(c, c.clone().add(delta.multiplyScalar(k)), fov)
}
export function closest(pose: Pose) {
  const target = v(...pose.target),
    eye = v(...pose.eye)
  target.y = Math.max(0, target.y)
  const offset = eye.clone().sub(target)
  const radius = offset.length()
  if (radius < 0.32) eye.copy(target).add(radius ? offset.setLength(0.32) : v(0, 0, 0.32))
  // Constrain the camera to the stepped footprint. Below the clearance
  // limit convert further dolly input to optical zoom.
  const setback = Math.min((16.12 - Math.abs(eye.x)) / 1.39, (16.25 - Math.abs(eye.z)) / 1.325)
  const floor = 0.33 + 3.25 * Math.min(4, Math.max(0, Math.ceil(setback)))
  eye.y = Math.max(floor, eye.y)
  if (eye.distanceToSquared(target) < 0.01) eye.z += 0.22
  const ratio = radius / eye.distanceTo(target)
  return at(
    target,
    eye,
    ratio < 0.99999
      ? Math.max(4, (Math.atan(Math.tan((pose.fov * Math.PI) / 360) * ratio) * 360) / Math.PI)
      : pose.fov
  )
}
// Frame the last carry of 214 + 137. Both film and exploration resolve this
// address in the same array, including all the way down to the flag change.
export const landingKey = gateKey(landing.row * columns + landing.col)

// Integrate a trapezoidal speed curve in log distance. This limits the
// per-frame ratio through three orders of magnitude without a hard brake.
function travel(u: number, ramp: number) {
  const s = Math.max(0, Math.min(1, u))
  const tail = Math.min(s, 1 - s)
  const d = (tail < ramp ? (tail * tail) / (2 * ramp) : tail - ramp * 0.5) / (1 - ramp)
  return s <= 0.5 ? d : 1 - d
}

function overhead(t: number, aspect: number) {
  // A tiny horizontal baseline keeps lookAt's east axis defined at the pole.
  const fit = Math.max(1, 1 / aspect)
  const altitude = 6530 * fit
  if (t < 56) {
    const u = travel((t - 49) / 7, 0.17)
    const h = 45 * wide(aspect) * Math.pow(altitude / (45 * wide(aspect)), u)
    const c = v(-230 * (1 - u), 0, -200 * (1 - u))
    const tilt = 0.68 * (1 - u) ** 2 + 0.00001
    return at(c, c.clone().add(v(0.43 * h * (1 - u) ** 3, h, -tilt * h)), 62 - 4 * u)
  }
  const u = travel((t - 57.4) / 6.42, 0.19)
  const settle = smooth(64.46, 65.98, t)
  const arrive = smooth(0.58, 1, u)
  const range = 3.22 * wide(aspect)
  const portrait = smooth(1, 2, wide(aspect))
  const finish = 1.16 + portrait * 0.52
  const distance = altitude * Math.pow(range / altitude, u) * Math.pow(finish / range, settle)
  // A tall frame starts farther back. Stay above the preceding row of
  // raised flags until the lens has crossed their tips, then level out.
  const level = smooth(64.46 + 0.66 * portrait, 65.98, t)
  const tilt = 0.00001 + 0.86 * arrive + 0.52 * level
  const yaw = 0.21 * arrive - 0.33 * settle
  // Reduce the off-axis distance in screen space while closing in.
  const lock = 1 - ((1 - u) ** 2 * distance) / altitude
  const target = v(
    cx(landing.col) * lock,
    1.75 * arrive - 0.025 * settle,
    cz(landing.row) * lock + 0.08 * arrive + 0.27 * settle
  )
  const direction = v(Math.sin(tilt) * Math.sin(yaw), Math.cos(tilt), -Math.sin(tilt) * Math.cos(yaw))
  return at(target, target.clone().addScaledVector(direction, distance), 58 - 12 * arrive - 4 * settle)
}
export function subject(t: number) {
  if (t >= 62.8 && t < 66) return landingKey
  return t < 8
    ? 'tower'
    : t < 11
    ? 'drum'
    : t < 23
    ? 'demo'
    : t < 31
    ? 'field'
    : t < 43
    ? 'rider'
    : t < 55
    ? 'field'
    : t < 66
    ? 'whole'
    : 'tower'
}
export function director(t: number, aspect: number): Pose {
  const k = wide(aspect)
  function shot(target: XYZ, eye: XYZ, fov = 46, fit = 1) {
    const c = v(...target)
    return at(
      c,
      v(...eye)
        .sub(c)
        .multiplyScalar(1 + (k - 1) * fit)
        .add(c),
      fov
    )
  }
  if (t < 8) {
    if (t < 5) {
      const u = t / 5
      const portrait = smooth(1, 2, k)
      return shot(
        [-81 - 18 * u + portrait * 14, 8 - 3 * u, -36 - 6 * u],
        [-30 - 3 * u, 10.52 - 3 * u, 9 - 2 * u],
        49,
        0.24
      )
    }
    const u = (t - 5) / 3
    return shot([2, 10 + u, -1], [-35 + 4 * u, 22 - u * 3, -33 - 4 * u], 51, 0.8)
  }
  if (t < 11) {
    const u = (t - 8) / 3
    return shot([-4.36, 14.97, -5.94], [-0.74 - 0.75 * u, 16.26 - 1.14 * u, -9.26 + 0.36 * u], 43, 0.69)
  }
  if (t < 23) {
    const u = (t - 11) / 12
    const a = -0.17 + u * 0.35
    const r = 5.97 - 0.29 * Math.sin(u * Math.PI)
    return shot(
      [exampleX, 1.47, exampleZ],
      [exampleX + r * Math.sin(a), 3.84 - 1.36 * u, exampleZ - r * Math.cos(a)],
      44,
      0.72
    )
  }
  if (t < 31) {
    const u = (t - 23) / 8
    return shot(
      [-92 - 28 * u, 1.4, -12 - 36 * u],
      [-76 - 22 * u, 4 + 16 * u * u, 11 - 38 * u],
      42,
      0.22
    )
  }
  if (t < 43) {
    const u = (t - 31) / 12,
      p = center('rider', t)!
    const angle = -0.56 - 1.72 * u
    const range = (5.73 - 0.88 * Math.sin(u * Math.PI)) * Math.min(2.15, 1 + (k - 1) * 0.63)
    return at(
      p,
      p.clone().add(v(Math.sin(angle) * range, -0.25 + 2.4 * u * u, Math.cos(angle) * range)),
      41
    )
  }
  if (t < 49) {
    const u = (t - 43) / 6
    const x = 51.6 + 4.32 * u
    return shot([x, 1.44, 43.3], [x - 3.15, 5.42 - 1.4 * u, 38.7], 42, 0.32)
  }
  if (t < 66) return overhead(t, aspect)
  const u = smooth(66, 72, t)
  return shot([-15, 10 + 6 * u, -70], [0, 15.26 + 3.8 * u, -1.05 - 8.4 * u], 56, 0)
}
