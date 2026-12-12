import { Vector3 } from 'three'
import { smooth } from '../../core/time.ts'

// Metres and seconds for the plateau. A prescribed, linearly growing
// excess acceleration starts when each object breaks contact. It is a
// narrative model of disruption, not a solution of the three-body problem.
export function rise(t: number, release = 12.5) {
  const u = Math.max(0, t - release)
  return (0.034 + 0.0108 * u) * u * u
}

export function drift(h: number, out = new Vector3()) {
  return out.set(0.062 * h, h, -0.24 * h)
}

export const axis = drift(1).normalize()
export const across = new Vector3(0.24, 0, 0.062).normalize()
export const along = new Vector3().crossVectors(across, axis)
export const air = (t: number) => 1 - smooth(25, 48, t)

// Stars are represented on a compressed celestial scale. Their apparent
// radii give complete occultation from the plateau when the axes coincide.
export const stars = [
  { band: '0171', distance: 13500, radius: 1675, swing: 0 },
  { band: '0304', distance: 21200, radius: 2110, swing: -0.193 },
  { band: '0193', distance: 31400, radius: 3230, swing: 0.178 },
]
export function sunAxis(t: number) {
  const a = 0.175 + (Math.asin(axis.y) - 0.175) * smooth(0, 30, t)
  return new Vector3(across.z * Math.cos(a), Math.sin(a), -across.x * Math.cos(a))
}
export function starPosition(i: number, t: number) {
  const { swing, distance } = stars[i]
  const phase = swing * smooth(54, 72, t)
  return sunAxis(t)
    .multiplyScalar(distance * Math.cos(phase))
    .addScaledVector(across, distance * Math.sin(phase))
}

export function atHeight(h: number, x = 0, z = 0) {
  return axis.clone().multiplyScalar(h).addScaledVector(across, x).addScaledVector(along, z)
}
