import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { grip, sleeve, uniform } from './operator-body.ts'
import { portrait } from './operator-head.ts'
import { costume } from './operator-material.ts'

export function createDrummer() {
  const group = new T.Group()
  const material = costume()
  const add = (geo: T.BufferGeometry) => {
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  // The stretched skin lies at z=-5.748. The padded head rests 8.6 cm
  // from that plane at full extension. The hands recoil after each beat.
  const angle = 1.343
  const reach = 0.38 + 0.795 * Math.sin(angle) + 0.086
  group.position.set(-4.4, 13, -5.748 - reach)
  group.rotation.y = Math.PI
  add(uniform())
  const head = add(portrait(2))
  head.position.y = 1.505
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  const up = v(0, 1, 0)
  function arm(side: number) {
    const upper = add(sleeve(true)),
      lower = add(sleeve(false)),
      hand = add(grip(side, true))
    const shoulder = v(0.195 * side, 1.405, 0)
    upper.position.copy(shoulder)
    return (t: number) => {
      const local = ((t - 9 - (side === 1 ? 2 : 0) + 10) % 4) - 2
      const enabled = smooth(7.6, 8.3, t)
      const lift = enabled * smooth(-0.82, -0.21, local) * (1 - smooth(0.02, 0.72, local))
      const swing = enabled * (1 - smooth(0, local < 0 ? 0.21 : 0.26, Math.abs(local)))
      hand.position.set(
        side * (0.34 + 0.07 * lift - 0.226 * swing),
        1.23 + 0.51 * lift + 0.13 * swing,
        -0.324 + 0.132 * lift - 0.188 * swing
      )
      hand.rotation.x = -0.61 + 0.96 * lift - (0.35 + angle) * swing
      const axis = hand.position.clone().sub(shoulder)
      const d = axis.length()
      axis.normalize()
      const u = (d * d + 0.306 ** 2 - 0.321 ** 2) / (2 * d)
      const bend = v(0.75 * side, -0.7, 1)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      lower.position
        .copy(shoulder)
        .addScaledVector(axis, u)
        .addScaledVector(bend, Math.sqrt(Math.max(0, 0.306 ** 2 - u * u)))
      upper.quaternion.setFromUnitVectors(up, axis.subVectors(lower.position, shoulder).normalize())
      lower.quaternion.setFromUnitVectors(
        up,
        axis.subVectors(hand.position, lower.position).normalize()
      )
    }
  }
  const arms = [arm(-1), arm(1)]
  return {
    group,
    update(t: number) {
      arms.forEach((a) => a(t))
      head.rotation.x = 0.23 + 0.04 * Math.sin(t * Math.PI)
      head.rotation.y = 0.12 * Math.sin((t * Math.PI) / 2)
    },
    dispose() {
      group.children.forEach((child) => (child as T.Mesh).geometry.dispose())
      material.dispose()
    },
  }
}
