import { smooth } from '../../core/time.ts'
import { orbit, V } from '../flatland/space.ts'
import type { Pose } from '../../core/free'

export const planetRadius = 10,
  shellRadius = 13.7,
  ringRadius = 18.7
export const irisOrigin = V(0, 10.9, 16.1)
export const sunAxis = V(-0.86, 0.39, 0.34).normalize()
export const ringTilt = 0.21
export const railPoint = (a: number) =>
  V(Math.sin(a) * Math.cos(ringTilt), Math.sin(a) * Math.sin(ringTilt), Math.cos(a)).multiplyScalar(
    ringRadius
  )
export const opening = (t: number) => smooth(30, 40.5, t)
export const fold = (t: number) => smooth(60, 66.75, t)
export const center = (t: number) => V(0, 4.2, 17).multiplyScalar(fold(t))
export const radius = (t: number) => 0.79 + (shellRadius - 0.79) * (1 - fold(t)) ** 1.3
export const eyeRadius = (t: number) => 7.1 * smooth(15.7, 21.5, t) * (1 - smooth(27.85, 29.91, t))
export const workerNormal = (t: number) =>
  V(0.34 * Math.tanh((t - 45) / 4), 0.22 + 0.047 * Math.sin(0.54 * t), 1).normalize()
export const worker = (t: number) => workerNormal(t).multiplyScalar(14.75 + 4 * smooth(54, 60, t))
export function mirrors(i: number, t: number) {
  const a = (t - 67) * 0.46 + i * 2.399
  const origin = center(t)
  const s = smooth(65, 68, t)
  if (i === 0) return origin
  return origin.add(
    V(
      (i === 1 ? -2.47 : i === 2 ? 2.66 : 0.63) + 0.19 * Math.sin(a),
      (i === 1 ? 0.52 : i === 2 ? 0.91 : 2.14) + 0.14 * Math.cos(a),
      (i === 1 ? -0.8 : i === 2 ? -1.01 : -1.27) + 0.33 * Math.sin(a)
    ).multiplyScalar(s)
  )
}
export const labels: Record<string, string> = {
  ring: '环轨',
  world: '行星',
  strand: '细丝',
  eye: '巨眼',
  shell: '薄膜',
  worker: '蚀刻船',
  orbs: '镜球',
  orb0: '镜球一',
  orb1: '镜球二',
  orb2: '镜球三',
  orb3: '镜球四',
}
export function position(id: string, t: number) {
  if (id === 'ring') return railPoint(0.34)
  if (id === 'world') return V()
  if (id === 'strand') return V(0, 3.7, 14.7)
  if (id === 'eye') return irisOrigin.clone()
  if (id === 'worker') return worker(t)
  if (id === 'orbs') return center(t).add(V(0.2, 1, 0))
  if (/^orb[0-3]$/.test(id)) return mirrors(+id[3], t)
  return id === 'shell' ? center(t) : null
}
export function subject(t: number) {
  return t < 8
    ? 'ring'
    : t < 15
    ? 'strand'
    : t < 30
    ? 'eye'
    : t < 41
    ? 'shell'
    : t < 50
    ? 'worker'
    : t < 67
    ? 'shell'
    : 'orbs'
}
export function focus(id: string, t: number, a: number) {
  const p = position(id, t) ?? V()
  if (id === 'world') return orbit(p, 37, -0.35, 0.32, a)
  if (id === 'ring') return orbit(p, 5, -0.68, 0.72, a)
  if (id === 'strand') return orbit(p, 15, -0.75, 0.29, a)
  if (id === 'eye') return orbit(p, 26, 0.19, -0.12, a)
  if (id === 'worker') return orbit(p, 2.62, 0.56, 0.39, a)
  if (id === 'orbs') return orbit(p, 10.2, 0.02, 0.07, a, 1.2)
  if (id.startsWith('orb')) return orbit(p, 3.24, -0.25, 0.14, a)
  return orbit(p, radius(t) * 4.26, -0.28, 0.44, a, 1.1)
}
export function director(t: number, a: number): Pose {
  const ease = (s: number, e: number) => smooth(s, e, t)
  if (t < 8) {
    const u = ease(-1, 9)
    const target = V().lerp(railPoint(0.19), u)
    return orbit(target, 51 * 0.089 ** u, -0.35 - 0.76 * u, 0.34 + 0.26 * u, a, 1.24, 45)
  }
  if (t < 15) {
    const u = ease(6, 17)
    return orbit(V(0, 6 - 4 * u, 14), 21 - 9 * u, -1.03 + 1.46 * u, 0.21 - 0.44 * u, a, 1.02, 46)
  }
  if (t < 23) {
    const u = ease(14, 24)
    return orbit(irisOrigin, 45 - 24 * u, 0.48 - 0.52 * u, -0.31 + 0.34 * u, a)
  }
  if (t < 30) {
    const u = ease(22, 30)
    return orbit(irisOrigin, 21 + 12 * u, -0.06 - 0.97 * u, 0.03 + 0.44 * u, a)
  }
  if (t < 41) {
    const u = ease(28, 43)
    return orbit(V(), 48.5 + 6 * u, -0.77 + 1.4 * u, 0.42 - 0.28 * u, a, 1.11)
  }
  if (t < 50) {
    const u = ease(40, 51)
    return orbit(
      worker(t).add(V(0, -0.04, -0.32)),
      2.3 + 2.1 * u,
      -1.13 + 2.6 * u,
      0.44 + 0.25 * Math.sin(Math.PI * u),
      a,
      1.09,
      44
    )
  }
  if (t < 60) {
    const u = ease(50, 60)
    const target = V().lerp(worker(t), 1 - u)
    return orbit(target, 4.78 * 11.5 ** u, 1.23 - 1.64 * u, 0.52 - 0.22 * u, a, 1.14, 43)
  }
  if (t < 67) {
    const u = ease(59.2, 67.5)
    const p = center(t)
    return orbit(p, 55 - 29 * u, -0.47 + 1.53 * u, 0.31 - 0.14 * u, a, 1.11)
  }
  const u = ease(66, 73)
  return orbit(V(0.22, 5.16, 17), 13.1 - 4.5 * u, 0.37 - 0.64 * u, 0.13 - 0.41 * u, a, 1.21, 41)
}
