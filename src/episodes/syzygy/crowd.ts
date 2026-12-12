import * as T from 'three'
import { columns, rows, cx, cz, memberX, memberZ } from '../human-computer/logic.ts'
import { wave, localCenter, salt, noise, witnessIndex } from './crowd-motion.ts'
import { troupe } from './crowd-close.ts'
import { swarms } from './crowd-cloud.ts'
import { ranks } from './crowd-field.ts'
export { witness, person } from './crowd-motion.ts'

const block = (x: number) => 50 + (Math.sign(x) * Math.max(0, Math.abs(x) - 48)) / 59.04

export function createCrowd() {
  const group = new T.Group()
  const high = troupe(42)
  const medium = ranks(true, 4250),
    low = ranks(false, 22400),
    distant = swarms()
  group.add(distant.group, low.mesh, medium.mesh, high.group)
  const matrix = new T.Matrix4(),
    frustum = new T.Frustum()
  const sphere = new T.Sphere(new T.Vector3(), 1.96),
    c = sphere.center
  const n = new T.Vector3(),
    o = new T.Vector3()
  const xv = Array.from({ length: columns }, (_, i) => cx(i))
  const zv = Array.from({ length: rows }, (_, i) => cz(i))
  const near: { i: number; key: number; d: number; p: T.Vector3; n: T.Vector3 }[] = []
  function update(t: number, camera: T.PerspectiveCamera) {
    const w = wave(t),
      eye = camera.position
    const vertical = Math.abs(eye.y - w.height - 0.94)
    // Invert the wide-field motion to find nearby source blocks. Only
    // neighbourhoods that can reach the camera need fully rigged bodies.
    const dx = eye.x - w.center.x,
      dz = eye.z - w.center.z
    const x = (w.cos * dx + w.sin * dz) / (w.scale * w.scale)
    const z = (w.cos * dz - w.sin * dx) / (w.scale * w.scale)
    distant.update(w, Math.floor(block(x)), Math.floor((z + 3000) / 60), vertical)
    high.begin()
    medium.mesh.count = low.mesh.count = 0
    near.length = 0
    if (vertical <= 104 + w.depth) {
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      )
      const r = (105 + w.widening) / w.scale
      const a = Math.max(0, Math.floor(block(x - r)) * 25)
      const b = Math.min(columns, Math.ceil(block(x + r)) * 25)
      const first = Math.max(0, Math.floor((z + 3000 - r) / 60) * 40)
      const last = Math.min(rows, Math.ceil((z + 3000 + r) / 60) * 40)
      for (let row = first; row < last; row++) {
        if (Math.abs(zv[row] - z) > r) continue
        for (let col = a; col < b; col++) {
          if (Math.abs(xv[col] - x) > r) continue
          for (let role = 0; role < 3; role++) {
            const i = (row * columns + col) * 3 + role
            const key = salt(i)
            noise(key, n)
            o.set(xv[col] + memberX[role], 0, zv[row] + memberZ[role])
            localCenter(i, o, n, w, c)
            const d = c.distanceToSquared(eye)
            if (d > (95 + 8 * n.x) ** 2) continue
            if (d > 14 * 14 && !frustum.intersectsSphere(sphere)) continue
            if (d < 11 * 11 && (i === witnessIndex || frustum.intersectsSphere(sphere))) {
              near.push({ i, key, d, p: c.clone(), n: n.clone() })
            } else if (d < (30 + 4 * n.y) ** 2) medium.draw(i, key, c, n, w)
            else low.draw(i, key, c, n, w)
          }
        }
      }
      near.sort((a, b) => a.d - b.d)
      for (let k = 0; k < near.length; k++) {
        const { i, key, p, n } = near[k]
        if (k < 42) high.draw(i, p, n, w)
        else medium.draw(i, key, p, n, w)
      }
    }
    medium.finish(w)
    low.finish(w)
    high.finish()
  }
  function hit(ray: T.Raycaster) {
    return high.hit(ray) ?? medium.hit(ray) ?? low.hit(ray)
  }
  function dispose() {
    distant.dispose()
    low.dispose()
    medium.dispose()
    high.dispose()
    group.clear()
  }
  return { group, update, hit, dispose }
}
