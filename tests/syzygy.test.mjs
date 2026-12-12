import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { catalog } from '../src/episodes/catalog.ts'
import { air, drift, rise, starPosition, stars } from '../src/episodes/syzygy/physics.ts'
import { center, closest, director, focus, subject } from '../src/episodes/syzygy/camera.ts'
import { person, witness, witnessIndex } from '../src/episodes/syzygy/crowd-motion.ts'
import { createMonument } from '../src/episodes/syzygy/monument.ts'

test('The plateau sees only one star until the orbital alignment breaks', () => {
  for (const t of [0, 9, 18, 30, 47, 54]) {
    const front = starPosition(0, t)
    for (const i of [1, 2]) {
      const back = starPosition(i, t)
      assert(front.angleTo(back) < 1e-6)
      assert(stars[i].radius / back.length() < stars[0].radius / front.length())
      assert(front.distanceTo(back) > stars[0].radius + stars[i].radius)
    }
  }
  const eye = new Vector3(...director(71, 16 / 9).eye)
  const a = starPosition(0, 71).sub(eye)
  for (const i of [1, 2]) {
    const b = starPosition(i, 71).sub(eye)
    const f = Math.asin(stars[0].radius / a.length()),
      r = Math.asin(stars[i].radius / b.length())
    assert(a.angleTo(b) > f - r && a.angleTo(b) < f + r, 'disks should overlap partially')
  }
})

test('The side view separates all three stellar disks and the close view clears each surface', () => {
  for (const aspect of [16 / 9, 1, 390 / 844]) {
    for (const t of [52, 69]) {
      const pose = focus('side', t, aspect)
      const camera = new PerspectiveCamera(pose.fov, aspect, 0.05, 98000)
      camera.position.fromArray(pose.eye)
      camera.lookAt(...pose.target)
      camera.updateMatrixWorld()
      const centres = []
      for (let i = 0; i < 3; i++) {
        const p = starPosition(i, t)
        const pixel = p.clone().project(camera)
        assert(Math.abs(pixel.x) < 0.75 && Math.abs(pixel.y) < 0.75)
        for (const other of centres) assert(Math.abs(pixel.y - other.y) > 0.25)
        centres.push(pixel)
        const close = closest(
          { eye: p.clone().addScalar(1).toArray(), target: p.toArray(), fov: 48 },
          t
        )
        assert(new Vector3(...close.eye).distanceTo(p) > stars[i].radius && close.fov < 48)
      }
    }
  }
})

test('The observer, relic, stones and loss of air share a reversible timeline', () => {
  assert.deepEqual(witness(12.5), witness(0))
  assert.deepEqual(person('operator:' + witnessIndex, 17), witness(17))
  assert.equal(person('operator:30000000', 15), null)
  assert(witness(18).y > 3)
  assert.equal(rise(19, 19), 0)
  assert.deepEqual(drift(rise(12.5)).toArray().map(Math.abs), [0, 0, 0])
  assert.equal(center('relic', 18).y, 28)
  assert(center('relic', 31).y > center('tower', 31).y)
  assert.equal(air(24), 1)
  assert.equal(air(48), 0)
  const tower = createMonument()
  try {
    const blocks = tower.group.getObjectByName('七重石台')
    const image = (t) => {
      tower.update(t)
      return blocks.instanceMatrix.array.slice()
    }
    assert.equal(blocks.count, 2980)
    const start = image(0),
      fracture = image(27)
    assert.notDeepEqual(fracture, start)
    image(70)
    assert.deepEqual(image(27), fracture)
    assert.deepEqual(image(0), start)
  } finally {
    tower.dispose()
  }
})

test('Film shots remain continuous and takeover preserves the lens on both aspect ratios', () => {
  const film = catalog.find((e) => e.id === 'syzygy').film
  const cuts = new Set(film.chapters.map((c) => c.start))
  for (const aspect of [16 / 9, 390 / 844]) {
    let prev
    for (let i = 0; i <= film.duration * 24; i++) {
      const t = i / 24,
        p = director(t, aspect)
      assert(center(subject(t), t))
      assert(p.fov > 0 && p.fov < 160)
      assert.deepEqual(closest(p, t), p, 'handover at ' + t)
      if (!cuts.has(t)) {
        const d = new Vector3(...p.eye).distanceTo(new Vector3(...p.target))
        for (const k of ['eye', 'target']) {
          const delta = new Vector3(...p[k]).distanceTo(new Vector3(...prev[k]))
          assert(delta < 1 + 0.048 * d, k + ' jumped at ' + t)
        }
      }
      prev = p
    }
  }
})
