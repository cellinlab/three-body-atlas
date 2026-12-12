import { Vector3, MathUtils } from 'three'
import { clamp } from '../../core/time.ts'

export const leadPhase = 0.21
export const period = 0.504
export const contacts = [0, 0.139, 0.34, 0.479]
export const speed = 10
export const phase = (input: number) => input - Math.floor(input)
const stance = 0.222
const travel = speed * period
const step = (travel * stance) / 2

type Key = [number, number, number, number]
const fronts: Key[] = [
  [0, -step, 0, 0],
  [stance, step, 0, 0],
  [0.315, 0.878, 0.134, -0.982],
  [0.431, 0.888, 0.355, -1.325],
  [0.558, 0.434, 0.513, -1.36],
  [0.666, -0.153, 0.6, -0.951],
  [0.809, -0.793, 0.338, -0.191],
  [0.901, -0.885, 0.119, 0.118],
  [1, -step, 0, 0],
]
const rears: Key[] = [
  [0, -step, 0, 0],
  [stance, step, 0, 0],
  [0.354, 1.023, 0.169, -0.911],
  [0.453, 1.054, 0.285, -1.184],
  [0.591, 0.805, 0.371, -1.232],
  [0.704, 0.152, 0.376, -1.131],
  [0.814, -0.567, 0.289, -0.68],
  [0.908, -0.829, 0.113, -0.287],
  [1, -step, 0, 0],
]

// Interpolate the recovery arc. At contact the hoof's relative velocity
// exactly cancels the forward travel, including the instant of release.
function sample(path: Key[], p: number, k: 1 | 2 | 3) {
  if (p <= stance) return k === 1 ? p * travel - step : 0
  let i = 1
  while (p > path[i + 1][0]) i++
  const a = path[i],
    b = path[i + 1],
    d = b[0] - a[0],
    t = (p - a[0]) / d
  const planted = k === 1 ? travel : 0
  const u = i === 1 ? planted : (b[k] - path[i - 1][k]) / (b[0] - path[i - 1][0])
  const v = i + 2 >= path.length ? planted : (path[i + 2][k] - a[k]) / (path[i + 2][0] - a[0])
  return MathUtils.lerp(a[k], b[k], t * t * (3 - 2 * t)) + d * t * (1 - t) * ((1 - t) * u - t * v)
}

export function hoofPose(cycle: number, leg: number) {
  const hind = leg < 2,
    p = phase(cycle - contacts[leg])
  const sign = leg % 2 === 0 ? -1 : 1
  const track = hind ? rears : fronts
  const z = sample(track, p, 1) + (hind ? 0.513 : -0.628)
  const angle = sample(track, p, 3)
  const y = sample(track, p, 2) + Math.abs(Math.sin(angle)) * 0.09
  return { x: sign * (hind ? 0.252 : 0.121), y, z, angle }
}
export function legPose(cycle: number, leg: number, root: Vector3) {
  const hind = leg < 2
  const { x, y, z, angle } = hoofPose(cycle, leg)
  const fetlock = new Vector3(
    x,
    y + 0.175 * Math.cos(angle) - 0.057 * Math.sin(angle),
    z + 0.057 * Math.cos(angle) + 0.175 * Math.sin(angle)
  )
  // The upper arm folds caudally, the thigh cranially. Move the scapula
  // before solving the two distal links so the foot never slides.
  const along = hind ? 0.333 + 0.307 * (z - 0.513) : -0.435 + 0.305 * (z + 0.628)
  const elbow = new Vector3(root.x, root.y - 0.345, along)
    .sub(root)
    .setLength(hind ? 0.423 : 0.384)
    .add(root)
  const a = hind ? 0.488 : 0.455,
    b = hind ? 0.41 : 0.386
  const direction = fetlock.clone().sub(elbow)
  const d = direction.length()
  direction.normalize()
  if (d > a + b - 0.003) elbow.addScaledVector(direction, d - a - b + 0.003)
  const length = Math.max(a - b + 0.0001, fetlock.distanceTo(elbow))
  const rise = (a * a - b * b + length * length) / (2 * length)
  const depth = Math.sqrt(Math.max(0, a * a - rise * rise)) * (hind ? -1 : 1)
  const perpendicular = new Vector3(0, -direction.z, direction.y).normalize()
  const knee = elbow.clone().addScaledVector(direction, rise).addScaledVector(perpendicular, depth)
  return { elbow, knee, fetlock, x, y, z, angle, contact: clamp(1 - y * 3.6) }
}
