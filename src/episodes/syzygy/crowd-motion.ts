import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { columns, rows, cx, cz, memberX, memberZ } from '../human-computer/logic.ts'
import { rise, drift } from './physics.ts'

export const witnessIndex = 3 * (2000 * columns + 1249) + 1
export const idOf = (i: number) => (i === witnessIndex ? 'witness' : 'operator:' + i)

// Each operator has a fixed address on the original board. Hash the address
// once for its personal drift and rotation. Translation is shared with the
// point cloud, so an operator emerging from the crowd has a stable trajectory.
export function salt(i: number) {
  let h = Math.imul(i ^ (i >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return h ^ (h >>> 16)
}
export function wave(t: number) {
  const height = rise(t),
    center = drift(height)
  const twist = 0.28 * smooth(155, 1920, height)
  const scale = 1 - 0.25 * smooth(380, 2500, height)
  const widening = (0.4 * Math.sqrt(height) + 0.048 * height) * smooth(0, 0.78, height)
  return {
    t,
    height,
    center,
    cos: scale * Math.cos(twist),
    sin: scale * Math.sin(twist),
    widening,
    depth: 0.24 * height,
    scale,
    loose: smooth(0.12, 4.8, height),
    float: smooth(0.05, 1.75, height),
    spin: Math.max(0, t - 13) * smooth(0, 2.8, height),
  }
}
export type Wave = ReturnType<typeof wave>

export function noise(h: number, out: T.Vector3) {
  return out.set(
    (h & 1023) / 511.5 - 1,
    ((h >>> 10) & 1023) / 511.5 - 1,
    ((h >>> 20) & 1023) / 511.5 - 1
  )
}
export function origin(i: number, out: T.Vector3) {
  const gate = Math.floor(i / 3),
    k = i % 3
  return out.set(cx(gate % columns) + memberX[k], 0, cz(Math.floor(gate / columns)) + memberZ[k])
}
export function localCenter(i: number, o: T.Vector3, n: T.Vector3, w: Wave, out: T.Vector3) {
  // A little outward drift makes the first row along the road readable as
  // people leave the formation. The witness clears the verge ahead of them.
  const crest = 0.38 * Math.sin(0.058 * o.x + 0.029 * o.z) * Math.cos(0.046 * o.z - 0.013 * o.x)
  const offset = i === witnessIndex ? 1.34 * w.float : 0
  const slope = i === witnessIndex ? 0.92 : n.x
  return out.set(
    w.center.x + o.x * w.cos - o.z * w.sin + slope * w.widening + offset,
    w.height + 0.94 + w.depth * (i === witnessIndex ? 0.04 : 0.62 * n.y + crest),
    w.center.z +
      o.x * w.sin +
      o.z * w.cos +
      (i === witnessIndex ? -0.45 : n.z) * w.widening -
      offset * 0.5
  )
}
const euler = new T.Euler()
const sizeVector = new T.Vector3()
const shift = new T.Matrix4().makeTranslation(0, -0.94, 0)
export function base(i: number, center: T.Vector3, n: T.Vector3, w: Wave, m: T.Matrix4) {
  const main = i === witnessIndex
  const angle = main ? -0.073 * w.spin : 0.21 * n.y * w.spin
  const pitch = main ? 0.4 * Math.sin(w.spin * 0.175) + 0.014 * w.spin : 0.186 * n.z * w.spin
  const lean = main ? -0.093 * w.spin : 0.15 * n.x * w.spin
  const size = main ? 1 : 1 + 0.031 * n.x
  euler.set(pitch, angle, lean, 'YXZ')
  m.makeRotationFromEuler(euler).scale(sizeVector.setScalar(size))
  m.setPosition(center.x, center.y + 0.94 * (size - 1), center.z)
  m.multiply(shift)
  return m
}
export function person(id: string, t: number): T.Vector3 | null {
  const i = id === 'witness' ? witnessIndex : /^operator:\d+$/.test(id) ? Number(id.slice(9)) : -1
  if (!(Number.isSafeInteger(i) && i >= 0 && i < 3 * columns * rows)) return null
  const w = wave(t),
    n = noise(salt(i), new T.Vector3())
  const c = localCenter(i, origin(i, new T.Vector3()), n, w, new T.Vector3())
  return new T.Vector3(0, 1.29, 0).applyMatrix4(base(i, c, n, w, new T.Matrix4()))
}
export const witness = (t: number) => person('witness', t)!
