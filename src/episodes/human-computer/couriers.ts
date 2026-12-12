import * as T from 'three'
import { leathers } from './courier-surface.ts'
import { leadPhase, period, phase, legPose, speed } from './courier-gait.ts'
import { barrel, cannon, hoof, upper, lower, headAndNeck, tail } from './courier-horse.ts'
import { lowerRider, upperRider, riderFace, streamer } from './courier-rider.ts'
import { contactMarks, trail } from './courier-dust.ts'

export function courierPosition(t: number) {
  return new T.Vector3(29, 0, (38 - t) * speed)
}

// x offset from the centre of a lane, longitudinal spacing, gait phase.
const east = [
  [0, 0, leadPhase],
  [3.14, 3.76, 0.53],
  [-2.62, 5.29, 0.06],
  [0.54, 8.42, 0.88],
  [2.12, 12.06, 0.32],
  [-1.45, 13.46, 0.76],
  [0.32, 17.94, 0.51],
]
const west = [
  [-1.19, 0, 0.36],
  [1.31, 2.04, 0.05],
  [0.14, 5.62, 0.847],
  [-2.05, 8.342, 0.1],
  [2.395, 10.26, 0.581],
  [-0.677, 15.71, 0.985],
]
const axis = new T.Vector3(0, -1, 0)
const tau = Math.PI * 2
const translation = (x: number, y: number, z: number) => new T.Matrix4().makeTranslation(x, y, z)
const pitch = (y: number, z: number, a: number) =>
  translation(0, y, z).multiply(new T.Matrix4().makeRotationX(a)).multiply(translation(0, -y, -z))
function span(a: T.Vector3, b: T.Vector3) {
  const d = b.clone().sub(a)
  const scale = new T.Vector3(1, d.length(), 1)
  const orientation = new T.Quaternion().setFromUnitVectors(axis, d.normalize())
  return new T.Matrix4().compose(a, orientation, scale)
}
export function createCouriers() {
  const group = new T.Group()
  const mat = leathers()
  const parts = {
    horse: barrel(),
    head: headAndNeck(),
    tail: tail(),
    saddle: lowerRider(),
    rider: upperRider(),
    face: riderFace(),
    young: riderFace(1),
    veteran: riderFace(0),
    flag: streamer(),
    thigh: upper(true),
    arm: upper(false),
    tibia: lower(true),
    radius: lower(false),
    cannon: cannon(),
    hoof: hoof(),
  }
  const colours = [0xfff3dc, 0x725852, 0xffebb5, 0x6b6160, 0xc08f84, 0x946f65, 0xdfbd8c]
  const materials = new Set<T.Material>([mat])
  const geometries = new Set<T.BufferGeometry>(Object.values(parts))
  const instances: T.InstancedMesh[] = []
  function lane(direction: number, train: number[][]) {
    const formation = new T.Group()
    group.add(formation)
    formation.position.x = direction * 29
    formation.rotation.y = direction === 1 ? 0 : Math.PI
    const actors = {} as Record<keyof typeof parts, T.InstancedMesh>
    const amount = train.length
    for (const k of Object.keys(parts) as Array<keyof typeof parts>) {
      const copies =
        k === 'hoof' || k === 'cannon' ? 4 : ['thigh', 'arm', 'tibia', 'radius'].includes(k) ? 2 : 1
      const mesh = new T.InstancedMesh(parts[k], mat, amount * copies)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 8), 14)
      if (!['saddle', 'rider', 'face', 'veteran', 'young', 'flag'].includes(k))
        for (let i = 0; i < amount; i++) {
          const colour = new T.Color(colours[(i + (direction < 0 ? 3 : 0)) % colours.length])
          for (let j = 0; j < copies; j++) mesh.setColorAt(i * copies + j, colour)
        }
      actors[k] = mesh
      instances.push(mesh)
      formation.add(mesh)
    }
    const contact = contactMarks(amount)
    const dust = trail(train, direction)
    instances.push(contact)
    for (const m of [dust.mesh, contact]) {
      materials.add(m.material as T.Material)
      geometries.add(m.geometry)
      formation.add(m)
    }
    return (t: number) => {
      formation.position.z = direction * (38 - t) * speed
      dust.update(t)
      const faces = [actors.face, actors.young, actors.veteran]
      for (const mesh of faces) mesh.count = 0
      train.forEach(([x, z, off], i) => {
        const cycle = phase(t / period + off),
          a = tau * (cycle - 0.139)
        const bob = -0.022 + 0.049 * Math.cos(tau * (cycle - 0.892))
        const base = translation(x, bob, z).multiply(pitch(1.22, 0, 0.082 * Math.cos(a)))
        const head = base.clone().multiply(pitch(1.339, -0.56, -0.058 * Math.cos(a + 0.41)))
        const rump = base.clone().multiply(pitch(1.38, 0.844, 0.075 * Math.sin(a - 0.6)))
        const body = base.clone().multiply(pitch(1.579, 0.017, -0.081 * Math.sin(a - 0.58)))
        const face = body
          .clone()
          .multiply(pitch(2.11, -0.328, 0.052 * Math.sin(a - 0.81)))
          .multiply(translation(0, 0, -0.328))
          .multiply(new T.Matrix4().makeRotationY(0.044 * Math.sin(t * 1.525 + off * tau)))
          .multiply(translation(0, 0, 0.328))
        const cloth = body
          .clone()
          .multiply(pitch(2.068, -0.24, 0.064 * Math.sin(1.2 * t + 2 * a + 0.08)))
        actors.horse.setMatrixAt(i, base)
        actors.head.setMatrixAt(i, head)
        actors.tail.setMatrixAt(i, rump)
        actors.saddle.setMatrixAt(i, base)
        actors.rider.setMatrixAt(i, body)
        const portrait = faces[(direction === 1 ? i : i + 1) % 3]
        portrait.setMatrixAt(portrait.count++, face)
        actors.flag.setMatrixAt(i, cloth)
        contact.setMatrixAt(i * 5, translation(x, 0.012, z).scale(new T.Vector3(1.32, 1, 2.81)))
        const local = base.clone().setPosition(0, base.elements[13], base.elements[14] - z)
        const origin = translation(x, 0, z)
        for (let leg = 0; leg < 4; leg++) {
          const hind = leg < 2
          const root = new T.Vector3(
            (leg % 2 === 0 ? -1 : 1) * (hind ? 0.188 : 0.191),
            1.232,
            hind ? 0.592 : -0.626
          ).applyMatrix4(local)
          const pose = legPose(cycle, leg, root)
          const upper = hind ? actors.thigh : actors.arm
          const lower = hind ? actors.tibia : actors.radius
          upper.setMatrixAt(i * 2 + (leg % 2), span(root, pose.elbow).premultiply(origin))
          lower.setMatrixAt(i * 2 + (leg % 2), span(pose.elbow, pose.knee).premultiply(origin))
          actors.cannon.setMatrixAt(i * 4 + leg, span(pose.knee, pose.fetlock).premultiply(origin))
          actors.hoof.setMatrixAt(
            i * 4 + leg,
            translation(x + pose.x, pose.y, z + pose.z).multiply(
              new T.Matrix4().makeRotationX(pose.angle)
            )
          )
          const s = pose.contact + 0.001
          contact.setMatrixAt(
            i * 5 + 1 + leg,
            translation(x + pose.x, 0.014, z + pose.z).scale(new T.Vector3(0.36 * s, 1, 0.43 * s))
          )
        }
      })
    }
  }
  const north = lane(1, east),
    south = lane(-1, west)
  function update(t: number) {
    north(t)
    south(t)
    for (const mesh of instances) mesh.instanceMatrix.needsUpdate = true
  }
  update(0)
  return {
    group,
    update,
    dispose() {
      for (const mesh of instances) mesh.dispose()
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      group.clear()
    },
  }
}
