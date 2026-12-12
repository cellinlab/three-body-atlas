import { Vector3 } from 'three'
import { clamp, smooth } from '../../core/time.ts'
import type { Pose } from '../../core/free'
import {
  positions,
  probePosition,
  probeScale,
  probeRotation,
  vesselPosition,
  jupiter,
  radius,
  count,
  events,
} from './layout.ts'
export function shot(center: Vector3, offset: Vector3, fov = 38): Pose {
  return { target: center.toArray(), eye: offset.add(center).toArray(), fov }
}
const fit = (aspect: number) => Math.max(1, 1.08 / aspect)

export function director(t: number, aspect: number): Pose {
  const portrait = 1 - smooth(0.55, 1.46, aspect)
  const center = new Vector3(),
    offset = new Vector3()
  if (t < 16 || t >= 60) {
    const last = t >= 60,
      travel = last ? 72 - t : t
    const push = last ? 1 - smooth(60, 72, t) : smooth(5, 16, t)
    const distance = (7.2 - (last ? 2.2 : 4.45) * push) * fit(aspect)
    const yaw = travel * (last ? -0.035 : 0.021)
    center
      .set(
        -(0.37 - 0.21 * portrait) * (1 - 0.75 * push) - 0.86 * push,
        -(0.425 - 0.29 * portrait) * (1 - 0.75 * push) * fit(aspect) - 0.148 * push,
        0
      )
      .multiplyScalar(probeScale)
      .add(probePosition(t))
    offset
      .set(Math.sin(yaw) * distance, 0.26 * Math.sin(travel * 0.23), Math.cos(yaw) * distance)
      .multiplyScalar(probeScale)
  } else if (t < 20) {
    const v = (t - 16) / 4
    center.copy(positions[25])
    offset.set(1.11 - 0.48 * v, 0.39 - 0.18 * v, 1.12 - 0.56 * v)
    offset.multiplyScalar(fit(aspect))
  } else if (t < 24) {
    const v = (t - 20) / 4
    center.copy(positions[25]).add(new Vector3(-0.037, 0.026, -0.32 + 0.67 * v))
    offset
      .set(-0.275 - 0.09 * v, 0.078 + 0.047 * v, -0.13 + 0.32 * v)
      .multiplyScalar(Math.sqrt(fit(aspect)))
  } else if (t < 34) {
    const v = (t - 24) / 10
    const lift = smooth(24, 34, t)
    center.copy(positions[25]).lerp(new Vector3(-4.2, 0, 3), lift)
    offset.set(3.2 + 26 * v, 0.98 + 19 * lift, 4.1 + 55 * lift)
    offset.multiplyScalar(1 + 0.64 * portrait)
  } else if (t < 48) {
    const u = smooth(34, 48, t)
    const x = probePosition(Math.min(t, 35.96)).x
    center.set(x * (1 - smooth(34.65, 36.82, t)), 0, positions[0].z - 21 * u)
    offset.set(
      2 - 29 * u,
      1.85 + 22 * u + 8 * smooth(34, 37.6, t),
      4.4 + 34 * u + 22 * smooth(34, 37.8, t)
    )
    offset.multiplyScalar(1 + 0.64 * portrait)
  } else {
    const v = (t - 48) / 12
    center.set(0, 0, 3 - 27 * v)
    offset.set(38 - 25 * v, 35 + 23 * v, 69 + 10 * v).multiplyScalar(1 + 0.64 * portrait)
  }
  return shot(center, offset)
}

export function shipId(id: string) {
  const i = id.startsWith('ship:') ? Number(id.split(':')[1]) : -1
  return Number.isInteger(i) && i >= 0 && i < count ? i : -1
}
export function landmark(id: string, t: number) {
  if (id === 'probe') return probePosition(t)
  if (id === 'planet') return jupiter.clone()
  if (id === 'fleet') return new Vector3()
  const i = shipId(id)
  return i >= 0 && t < events[i] ? vesselPosition(i, t) : null
}
export function focus(id: string, t: number, aspect: number): Pose {
  const center = landmark(id, t) ?? new Vector3()
  const scale = fit(aspect)
  if (id === 'probe')
    return shot(
      center,
      new Vector3(0.35, 0.28, 6.25).applyQuaternion(probeRotation(t)).multiplyScalar(probeScale * scale)
    )
  if (id === 'planet')
    return shot(
      center,
      new Vector3(-0.52, 0.145, 1).normalize().multiplyScalar(1280 * Math.min(scale, 3))
    )
  if (shipId(id) >= 0) {
    switch (id.split(':')[2]) {
      case 'bridge':
        return shot(
          center.add(new Vector3(-0.017, 0.058, -0.044)),
          new Vector3(-0.183, 0.064, -0.063).multiplyScalar(Math.sqrt(scale))
        )
      case 'engine':
        return shot(
          center.add(new Vector3(0.04, 0, 0.43)),
          new Vector3(0.16, 0.049, 0.392).multiplyScalar(Math.sqrt(scale))
        )
      default:
        return shot(
          center.add(new Vector3(0, 0.002, 0.072)),
          new Vector3(-0.945, 0.315, 0.795).multiplyScalar(Math.max(1, 1.25 / aspect))
        )
    }
  }
  return shot(center, new Vector3(43, 70, 85).multiplyScalar(Math.max(1, 1.5 / aspect)))
}

// Compress the last part of a dolly into optical zoom. The eye can keep
// approaching small details without disappearing inside the hull or planet.
export function closest(pose: Pose, t: number) {
  const target = new Vector3(...pose.target)
  const v = new Vector3(...pose.eye).sub(target)
  const distance = v.length()
  v.normalize()
  let min = 0
  const fromPlanet = target.distanceTo(jupiter)
  if (fromPlanet < radius) min = radius + fromPlanet + 1
  const local = target.clone().sub(probePosition(t))
  if (local.lengthSq() < 0.028 ** 2) {
    const inverse = probeRotation(t).invert()
    const dir = v.clone().applyQuaternion(inverse)
    local.applyQuaternion(inverse).x += 0.006
    const radial = clamp((0.028 - local.x) / 0.035, 0.23, 1)
    min = Math.min(
      0.036,
      1 / Math.hypot(dir.x / 0.027, dir.y / (0.012 * radial), dir.z / (0.012 * radial))
    )
    if (dir.x * local.x < 0) min += Math.abs(local.x * dir.x)
  }
  const p = new Vector3()
  if (min === 0 && Math.abs(target.y) < 0.8) {
    for (let i = 0; i < count; i++) {
      if (t >= events[i]) continue
      vesselPosition(i, t, p).sub(target)
      if (Math.abs(p.x) > 0.21 || Math.abs(p.y) > 0.115 || Math.abs(p.z) > 0.515) continue
      min = Math.min(
        (0.215 + Math.sign(v.x) * p.x) / Math.max(1e-6, Math.abs(v.x)),
        (0.123 + Math.sign(v.y) * p.y) / Math.max(1e-6, Math.abs(v.y)),
        (0.535 + Math.sign(v.z) * p.z) / Math.max(1e-6, Math.abs(v.z))
      )
      break
    }
  }
  if (distance < min && distance > 0) {
    const u = distance / min
    return shot(target, v.multiplyScalar(min * (1 + 0.15 * (1 - u) * u)), Math.max(1, pose.fov * u))
  }
  const eye = new Vector3(...pose.eye)
  if (eye.distanceTo(jupiter) < radius + 1)
    eye
      .sub(jupiter)
      .setLength(radius + 1)
      .add(jupiter)
  return { ...pose, eye: eye.toArray() }
}
