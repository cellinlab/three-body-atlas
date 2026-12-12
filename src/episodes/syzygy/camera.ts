import { Vector3 } from 'three'
import { smooth } from '../../core/time.ts'
import type { Pose } from '../../core/free'
import { drift, rise, atHeight, stars, starPosition, sunAxis, across } from './physics.ts'
import { person, witness } from './crowd-motion.ts'
import { relic } from './monument-instrument.ts'
import { terrainY } from './plateau.ts'

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
function shot(eye: Vector3, target: Vector3, fov: number): Pose {
  return { eye: eye.toArray(), target: target.toArray(), fov }
}
function field(deg: number, aspect: number, fit: number) {
  return (Math.atan(Math.tan((deg * Math.PI) / 360) * Math.max(1, fit / aspect)) * 360) / Math.PI
}

export const points = [
  { id: 'tower', name: '石台' },
  { id: 'witness', name: '旗手' },
  { id: 'relic', name: '浑仪' },
  { id: 'trace', name: '遗迹' },
  { id: 'suns', name: '三日' },
]
export const labels: Record<string, string> = {
  ...Object.fromEntries(points.map(({ id, name }) => [id, name])),
  side: '侧视',
  stream: '星流',
  sun0: '金日',
  sun1: '赤日',
  sun2: '苍日',
}
export const starID = (id: string) => /^sun[012]$/.test(id)
export function center(id: string, t: number) {
  if (id === 'tower') return drift(rise(t, 22)).add(V(0, 15, 0))
  if (id === 'relic') return relic(t)
  if (id === 'trace') return V()
  if (id === 'stream') return atHeight(5300)
  if (id === 'suns') return starPosition(0, t)
  if (id === 'side') return sunAxis(t).multiplyScalar(19600)
  if (starID(id)) return starPosition(+id[3], t)
  return person(id, t)
}

export function subject(t: number) {
  if (t < 7) return 'tower'
  if (t < 12.5) return 'relic'
  if (t < 20) return 'witness'
  if (t < 29) return 'tower'
  if (t < 32.5) return 'relic'
  if (t < 36) return 'tower'
  if (t < 47) return 'trace'
  return t < 54 ? 'stream' : 'suns'
}
export function focus(id: string, t: number, aspect: number) {
  const p = center(id, t) ?? V()
  const around = (off: Vector3, fov: number, fit: number) =>
    shot(p.clone().add(off), p, field(fov, aspect, fit))
  switch (id) {
    case 'tower':
      return around(V(43, 14, 81).multiplyScalar(1 + smooth(25, 56, t) * 1.75), 43, 1.13)
    case 'trace':
      return around(V(435, 7840, 1620), 57, 1.03)
    case 'relic':
      return around(V(5.3, 1.5, 7.6), 49, 0.98)
    case 'suns':
      return shot(sunAxis(t).multiplyScalar(4250), p, field(42, aspect, 1.23))
    case 'side':
      return around(V().crossVectors(across, sunAxis(t)).multiplyScalar(25000), 78, 0.63)
    case 'stream':
      return around(V(5000, -1900, 7900), 63, 1.07)
  }
  if (starID(id)) {
    const delta = across.clone().multiplyScalar(1.32).addScaledVector(sunAxis(t), -0.72).normalize()
    return around(delta.multiplyScalar(stars[+id[3]].radius * 3.1), 48, 1)
  }
  return around(V(2.91, 0.31, -3.33), 44, 0.74)
}
export function closest(pose: Pose, t: number) {
  const target = V(...pose.target),
    eye = V(...pose.eye)
  eye.y = Math.max(eye.y, Math.max(0, terrainY(eye.x, eye.z)) + 0.18)
  const d = eye.clone().sub(target)
  const radius = d.length()
  // A camera travelling toward the solid terrace stops at its facing
  // stones. Continue magnifying optically until the courses separate.
  if (t < 24) {
    const span = Math.max(Math.abs(eye.x), Math.abs(eye.z))
    const tiers = Math.min(7, Math.max(0, Math.ceil((30.15 - span) / 3.05)))
    const limit = (0.24 + (tiers * 23) / 7) * (1 - smooth(19, 24, t))
    eye.y = Math.max(eye.y, limit)
  }
  if (eye.distanceToSquared(target) < 0.24 ** 2)
    eye.copy(target).add(radius ? d.setLength(0.24) : V(0, 0, 0.24))
  for (let i = 0; i < stars.length; i++) {
    const c = starPosition(i, t)
    const min = stars[i].radius * 1.014
    if (eye.distanceTo(c) < min) {
      d.subVectors(eye, c)
      if (d.lengthSq() < 0.000001) d.copy(c).negate()
      eye.copy(c).add(d.setLength(min))
    }
  }
  const dist = eye.distanceTo(target)
  if (dist < 0.001) eye.z += 0.04
  const ratio = radius / Math.max(0.001, dist)
  return shot(
    eye,
    target,
    ratio < 0.99999
      ? Math.max(0.95, (Math.atan(Math.tan((pose.fov * Math.PI) / 360) * ratio) * 360) / Math.PI)
      : pose.fov
  )
}

export function director(t: number, aspect: number): Pose {
  const f = (deg: number, fit = 0.9) => field(deg, aspect, fit)
  const orbit = (p: Vector3, v: Vector3, deg: number, fit = 0.93) => shot(v.add(p), p, f(deg, fit))
  if (t < 7) {
    const u = t / 7
    return shot(V(11 - 22 * u, 5.7 + 10.1 * u, 98 - 14 * u), V(6, 16 + 7 * u, 0), f(44 - 4 * u, 1.05))
  }
  if (t < 12.5) {
    const u = (t - 7) / 5.5
    return orbit(relic(t), V(-5.48 + 2.02 * u, -2.62 + 0.13 * u, 8.78 - 0.83 * u), 46 - 4 * u)
  }
  if (t < 20) {
    const u = (t - 12.5) / 7.5
    const pan = smooth(0, 0.53, u)
    const w = witness(t)
    w.y -= 1.01 * (1 - pan)
    const a = 0.41 + 0.97 * u
    const r = 1.89 + 1.93 * pan + 2.46 * u * u
    return orbit(
      w,
      V(r * Math.sin(a), 0.17 - 0.83 * u - 0.67 * u * u, -r * Math.cos(a)),
      41 + 7 * u,
      0.64
    )
  }
  if (t < 29) {
    const u = (t - 20) / 9
    const target = center('tower', t)!
    target.y += u * 6
    const a = 0.64 - 1.11 * u,
      r = 77 + 16 * u
    return orbit(target, V(r * Math.sin(a), -9 + 23 * u, r * Math.cos(a)), 43 + 6 * u, 1.14)
  }
  if (t < 32.5) {
    const u = (t - 29) / 7
    const a = -1.42 + 2.49 * u
    const r = 10.9 + 7.9 * u * u
    return orbit(relic(t), V(r * Math.sin(a), -3.4 + 10.5 * u, r * Math.cos(a)), 48 - 4 * u)
  }
  if (t < 36) {
    // Let daylight show underneath the stone raft before looking down.
    const u = (t - 32.5) / 3.5
    return shot(V(35 - 27 * u, 5.1 - 0.8 * u, 99 - 26 * u), V(0, 18 + 10 * u, -3), f(49 + 8 * u, 1.12))
  }
  if (t < 47) {
    const u = (t - 36) / 11
    const k = 1 - (1 - u) ** 1.64
    const y = 223 * Math.pow(40, k)
    const a = 0.77 * (1 - k) + 0.002
    const p = V(0, 44 * (1 - k), 0)
    const z = y * (0.4 * (1 - k) + 0.083)
    return orbit(p, V(z * Math.sin(a), y, z * Math.cos(a)), 60 - 9 * k, 1.03)
  }
  if (t < 54) {
    const u = (t - 47) / 7
    const a = 0.87 - u * 1.26
    const r = 9570 - 4620 * u
    return shot(
      atHeight(2370 - 230 * u, r * Math.cos(a), r * Math.sin(a)),
      atHeight(3290 + 1110 * u),
      48 + 4 * u
    )
  }
  const u = smooth(54, 72, t)
  const eye = atHeight(1820 + 3590 * u, 230 * (1 - u), 300 * (1 - u))
  return shot(eye, starPosition(0, t), f(65 - 29 * u, 1.3))
}
