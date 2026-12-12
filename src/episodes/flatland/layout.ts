import { clamp, smooth } from '../../core/time.ts'
import type { Pose } from '../../core/free'
import { orbit, V } from './space.ts'

// x and z identify a fixed deposition site. y is measured from the common sheet.
// The separate duration and fall height compress orbital distances for the film.
export interface Body {
  id: string
  name: string
  x: number
  z: number
  radius: number
  start: number
  end: number
  kind: number
  hue: number
}
export const bodies: Body[] = [
  {
    id: 'neptune',
    name: '海王星',
    x: -26,
    z: -8,
    radius: 2.95,
    start: 6,
    end: 12.4,
    kind: 1,
    hue: 0x479bff,
  },
  {
    id: 'saturn',
    name: '土星',
    x: 22,
    z: -15,
    radius: 3.2,
    start: 15.2,
    end: 20.7,
    kind: 2,
    hue: 0xf5c57c,
  },
  {
    id: 'moon',
    name: '月球',
    x: -10.7,
    z: 16,
    radius: 0.49,
    start: 22.1,
    end: 24.8,
    kind: 6,
    hue: 0xcbbca6,
  },
  {
    id: 'earth',
    name: '地球',
    x: -16,
    z: 17.5,
    radius: 1.94,
    start: 23.6,
    end: 30.6,
    kind: 3,
    hue: 0x4fbaff,
  },
  {
    id: 'mercury',
    name: '水星',
    x: 10,
    z: -14,
    radius: 0.69,
    start: 32,
    end: 35.5,
    kind: 6,
    hue: 0xd7a588,
  },
  { id: 'sun', name: '太阳', x: 0, z: 0, radius: 6.5, start: 40, end: 48.8, kind: 0, hue: 0xff9834 },
  {
    id: 'jupiter',
    name: '木星',
    x: 24,
    z: 10.5,
    radius: 4.53,
    start: 56.2,
    end: 62.4,
    kind: 4,
    hue: 0xe2a17a,
  },
  {
    id: 'uranus',
    name: '天王星',
    x: -7.3,
    z: -21,
    radius: 2.31,
    start: 60,
    end: 65,
    kind: 5,
    hue: 0x39c2d9,
  },
  {
    id: 'mars',
    name: '火星',
    x: 6.5,
    z: 19.8,
    radius: 0.89,
    start: 57,
    end: 61,
    kind: 6,
    hue: 0xc24729,
  },
  {
    id: 'venus',
    name: '金星',
    x: -13,
    z: -14,
    radius: 1.27,
    start: 35,
    end: 39,
    kind: 6,
    hue: 0xffc584,
  },
]
export const find = (id: string) => bodies.find((b) => b.id === id)
export const state = (b: Body, t: number) => clamp((t - b.start) / (b.end - b.start))
export const spread = (b: Body, t: number) => b.radius * 2.13 * Math.sqrt(state(b, t))
export function height(b: Body, t: number) {
  const speed = (b.radius * 2) / (b.end - b.start)
  return b.radius - ((t - b.start) * speed) / (1 + Math.max(0, b.start - t) * 0.075)
}
export function position(id: string, t: number) {
  const b = find(id)
  return b ? V(b.x, Math.max(0, height(b, t)), b.z) : id === 'all' ? V() : null
}
export const direction = (b: Body) => (b.kind === 0 ? 0.53 : Math.atan2(-b.x, -b.z) + 0.52)
export function focus(id: string, t: number, a: number) {
  const b = find(id)
  if (!b) return orbit(V(), 91, -0.04, 1.54, a, 1.24, 40)
  const r = b.radius
  return orbit(
    position(id, t)!,
    r * (b.id === 'saturn' ? 11.3 : 7.6 + 1.04 * state(b, t)),
    direction(b),
    0.51 + 0.66 * state(b, t),
    a,
    1
  )
}
export function subject(t: number) {
  return t < 7 || t >= 63
    ? 'all'
    : t < 14
    ? 'neptune'
    : t < 21
    ? 'saturn'
    : t < 38
    ? 'earth'
    : t < 55
    ? 'sun'
    : 'jupiter'
}
export function director(t: number, aspect: number): Pose {
  const at = (lo: number, hi: number) => smooth(lo, hi, t)
  if (t < 7) {
    const u = at(-3, 10)
    return orbit(
      V(-5 - u * 9, 8.6, -2),
      69 - u * 26,
      -0.38 - 0.48 * u,
      0.21 + 0.31 * u,
      aspect,
      1.15,
      40
    )
  }
  if (t >= 63) {
    const u = at(62, 72)
    return orbit(
      V(8 * (1 - u), 0, 3 * (1 - u)),
      55 + 40 * u,
      0.29 - 0.28 * u,
      0.62 + 0.93 * u,
      aspect,
      1.24,
      39
    )
  }
  const id = subject(t),
    b = find(id)!,
    r = b.radius,
    target = position(id, t)!
  const around = (d: number, az: number, elevation: number, fit = 1) =>
    orbit(target, d * r, az, elevation, aspect, fit)
  const bearing = direction(b)
  if (t < 14) {
    const s = at(6, 14.6)
    return around(5.55 + 2.65 * s, bearing - 0.82 * s, 0.26 + 1.14 * s)
  }
  if (t < 21) {
    const s = at(13, 22)
    return around(6.6 + 2.3 * s, bearing + 0.77 - 0.9 * s, 0.2 + 0.83 * s, 1.29)
  }
  if (t < 30) {
    const s = at(19, 31)
    return around(4.2 + 3.3 * s, bearing + 0.81 - 1.23 * s, 0.27 + 0.38 * s)
  }
  if (t < 38) {
    const s = at(29, 39)
    target.x -= r * 1.45 * (1 - s)
    return around(3.3 + 7 * s, bearing - 1.04 + 0.48 * s, 0.95 + 0.56 * s)
  }
  if (t < 49) {
    const s = at(37, 50)
    return around(5.16 + 2.02 * s, 0.22 - 0.74 * s, 0.16 + 0.76 * s, 1.17)
  }
  if (t < 55) {
    const s = at(48, 56)
    target.x += r * 1.85 * (1 - s)
    return around(3.05 + 5.85 * s, 0.45 + 0.28 * s, 0.65 + 0.77 * s)
  }
  const s = at(54, 64)
  return around(4.1 + 4.07 * s, bearing - 1.17 * s, 0.29 + 0.79 * s)
}
