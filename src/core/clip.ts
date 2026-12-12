import { Vector3 } from 'three'
import type { Pose } from './free'
import { smooth } from './time.ts'

export type Clip = {
  start: number
  end: number
  pose?: Pose
  motion?: 'fixed' | 'orbit' | 'push'
}
const up = new Vector3(0, 1, 0)

// The live preview and the offline encoder evaluate the same camera at
// absolute story time. No motion is accumulated from previous frames.
export function clipPose(clip: Clip, t: number): Pose | undefined {
  const { pose, motion, start, end } = clip
  if (!pose || !motion || motion === 'fixed') return pose
  const u = smooth(start, end, t)
  if (motion === 'push') {
    const half = (pose.fov * Math.PI) / 360
    return { ...pose, fov: (Math.atan(Math.tan(half) * (1 - 0.35 * u)) * 360) / Math.PI }
  }
  const center = new Vector3(...pose.target)
  const eye = new Vector3(...pose.eye)
    .sub(center)
    .applyAxisAngle(up, 0.53 * u)
    .add(center)
  return { ...pose, eye: eye.toArray() }
}
