import * as T from 'three'
import { clamp, smooth } from '../../core/time.ts'

export const columns = 50,
  rows = 40,
  count = columns * rows
export const probeScale = 0.011
export const home = new T.Vector3(0.775, 1.27, -44.8)
export const jupiter = new T.Vector3(0.462, -0.863, -0.212).normalize().multiplyScalar(355).add(home)
export const radius = 355 * Math.sqrt(1 - 0.485 ** 2)
export const variantOf = (i: number) => i % 3
// Three flotillas share the parade formation. A shallow offset between decks
// keeps the rows legible when the camera is level with the formation.
export function shipAt(i: number) {
  const row = Math.floor(i / columns)
  const col = row % 2 === 0 ? i % columns : columns - 1 - (i % columns)
  const x = (col - 24.5) * 1.55 + (Math.floor(col / 10) - 2) * 0.78
  const z = (19.5 - row) * 2.15 + (2 - Math.floor(row / 8)) * 0.84
  const y = (((Math.floor(col / 10) + Math.floor(row / 8) * 2) % 3) - 1) * 0.32 + 0.062 * (row % 4)
  return new T.Vector3(x, y, z)
}
export const positions = Array.from({ length: count }, (_, i) => shipAt(i))
export function departure(t: number) {
  return Math.pow(Math.max(0, t - 37), 2) * 0.61
}
const phase = Math.sqrt(1 + (count - 3) * 0.019) - 1
export function eventTime(i: number) {
  if (i >= count - 2) return Infinity
  return 34 + (23.95 * (Math.sqrt(1 + i * 0.019) - 1)) / phase
}
export const events = positions.map((_, i) => eventTime(i))
export function vesselPosition(i: number, time: number, out = new T.Vector3()) {
  out.copy(positions[i])
  if (i >= count - 2) out.z -= departure(time)
  return out
}
export function probePosition(t: number, out = new T.Vector3()) {
  if (t < 30) return out.copy(home)
  if (t < 34) {
    const u = smooth(30, 34, t)
    return out.lerpVectors(home, positions[0], u).addScaledVector(arc, Math.sin(u * Math.PI))
  }
  if (t >= 57.95) {
    return out.copy(positions[count - 3]).addScaledVector(exit, smooth(57.95, 60, t))
  }
  const f = 1 + phase * clamp((t - 34) / 23.95)
  const n = clamp((f * f - 1) / 0.019, 0, count - 3)
  const i = Math.min(count - 4, Math.floor(n))
  return out.lerpVectors(positions[i], positions[i + 1], n - i)
}
const arc = new T.Vector3(-10, 5, 0),
  exit = new T.Vector3(-6, 3, -4)
export function probeRotation(t: number, out = new T.Quaternion()) {
  if (t < 30 || t >= 60) {
    const travel = t >= 60 ? 72 - t : t
    return out.setFromEuler(new T.Euler(0, -0.038 * travel, 0.33 + 0.044 * Math.sin(travel * 0.32)))
  }
  const direction = probePosition(t + 0.0001).sub(probePosition(t))
  if (direction.lengthSq() <= 1e-12) return out.identity()
  return out.setFromUnitVectors(new T.Vector3(-1, 0, 0), direction.normalize())
}
