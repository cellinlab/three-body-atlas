import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { closest, director, focus, landmark } from '../src/episodes/droplet/camera.ts'
import { count, events, home, positions, probePosition } from '../src/episodes/droplet/layout.ts'
import { createFleet } from '../src/episodes/droplet/fleet.ts'
import { vesselGeometry } from '../src/episodes/droplet/vessel.ts'
import { clipPose } from '../src/core/clip.ts'
import { validateRender } from '../scripts/render-movie.mjs'

test('The camera cuts at 16 seconds but the observer and 2,000 ships occupy the same space', () => {
  for (const t of [0, 15.36, 16, 24, 30]) {
    assert.deepEqual(probePosition(t), home)
    for (let i = 0; i < count; i++) assert.deepEqual(landmark('ship:' + i, t), positions[i])
  }
  events.forEach((time, i) => {
    if (!Number.isFinite(time)) return
    assert(probePosition(time).distanceTo(positions[i]) < 1e-7)
    assert(landmark('ship:' + i, time - 0.00001))
    assert.equal(landmark('ship:' + i, time), null)
  })
})
test('The selected vessel keeps the highest LOD, including late indices and time reversal', () => {
  const fleet = createFleet(new T.Texture())
  const camera = new T.PerspectiveCamera(38, 16 / 9, 0.001, 6000)
  for (const [t, i] of [
    [0, 1975],
    [33, 1004],
    [50, 1999],
    [15.36, 1324],
  ]) {
    const pose = focus('ship:' + i, t, 16 / 9)
    camera.position.fromArray(pose.eye)
    camera.lookAt(...pose.target)
    fleet.update(t, camera, 1080, i)
    assert.equal(fleet.level(i), 2)
    const tiers = positions.map((_, j) => fleet.level(j))
    assert(tiers.filter((l) => l === 2).length <= 4)
    assert(tiers.filter((l) => l > 0).length <= 36)
    assert.equal(fleet.liveCount(), events.filter((e) => t < e).length)
    assert(tiers.filter((l) => l >= 0).length < fleet.liveCount())
  }
  fleet.update(61, camera, 1080, 1324)
  assert.equal(fleet.level(1324), -1)
})
test('All three designs retain their scale across all levels of detail', () => {
  for (let kind = 0; kind < 3; kind++) {
    let last = 0,
      dimensions
    for (let level = 0; level < 3; level++) {
      const g = vesselGeometry(level > 0, kind, level === 2)
      const size = g.boundingBox.getSize(new T.Vector3())
      const triangles = g.attributes.position.count / 3
      assert(triangles > last && triangles <= [200, 7000, 35000][level])
      assert(Math.abs(size.z - 1) < 1e-6)
      assert(size.x <= 0.42 && size.y <= 0.23)
      if (dimensions) assert(dimensions.distanceTo(size) < 0.01)
      dimensions = size
      assert(g.attributes.normal.array.every(Number.isFinite))
      last = triangles
      g.dispose()
    }
  }
})
test('Taking control at 15.36s is continuous and another wheel step still magnifies the reflection', () => {
  const distance = (p) => new T.Vector3(...p.target).distanceTo(new T.Vector3(...p.eye))
  const span = (p) => distance(p) * Math.tan((p.fov * Math.PI) / 360)
  for (const aspect of [16 / 9, 390 / 844]) {
    const t = 15.36
    const pose = director(t, aspect)
    assert.deepEqual(closest(pose, t), pose)
    let last = span(pose)
    for (const k of [0.8, 0.6, 0.4, 0.2, 0.1]) {
      const eye = pose.eye.map((v, i) => pose.target[i] + k * (v - pose.target[i]))
      const next = closest({ ...pose, eye }, t)
      assert(span(next) < last)
      last = span(next)
    }
  }
})
test('Custom motion is deterministic, defined on absolute time, and validated before encoding', () => {
  const pose = focus('ship:25', 16, 16 / 9)
  const clip = validateRender({ slug: 'droplet', start: 16, end: 20, pose, motion: 'orbit' })
  const mid = clipPose(clip, 18)
  assert.notDeepEqual(mid.eye, pose.eye)
  assert.deepEqual(mid.target, pose.target)
  assert.deepEqual(clipPose({ ...clip, motion: 'fixed' }, 19), pose)
  assert(clipPose({ ...clip, motion: 'push' }, 19).fov < pose.fov)
  assert.deepEqual(mid, clipPose(clip, 18))
  assert.equal(clipPose({ start: 0, end: 2 }, 1), undefined)
  for (const invalid of [
    { width: 983 },
    { start: -1 },
    { start: 22 },
    { end: 16.001 },
    { pose: { ...pose, target: pose.eye } },
    { motion: 'missing' },
    { fps: 0 },
  ]) {
    assert.throws(() => validateRender({ ...clip, ...invalid }))
  }
})
