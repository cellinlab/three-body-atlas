import assert from 'node:assert/strict'
import test from 'node:test'
import { statSync } from 'node:fs'
import { Vector3 } from 'three'
import { catalog } from '../src/episodes/catalog.ts'
import { track, offset, position, director } from '../src/episodes/canal/course.ts'
import { bodies, spread, height, state } from '../src/episodes/flatland/layout.ts'
import { opening, fold, eyeRadius, worker, shellRadius, radius } from '../src/episodes/sophon/layout.ts'
import { spin, street } from '../src/episodes/bunker/camera.ts'
import { probe, scaleAt } from '../src/episodes/fourth-dimension/camera.ts'

test('All ten gallery entries have films and the second batch has local scores', () => {
  assert.equal(catalog.length, 10)
  for (const [index, { film, id }] of catalog.entries()) {
    assert.equal(film.duration, 72)
    assert(film.chapters.length >= 7)
    for (const c of film.chapters) assert(c.title.length && c.text.length)
    if (index >= 3)
      assert(statSync(new URL('../public/audio/atlas/' + id + '.mp3', import.meta.url)).size > 0)
  }
})

test('All planets cross one common sheet, with area proportional to elapsed contact', () => {
  assert.equal(bodies.length, 10)
  for (const b of bodies) {
    const mid = (b.start + b.end) / 2
    assert.equal(state(b, 0), 0)
    assert(Math.abs(height(b, mid)) < 1e-6)
    assert(Math.abs(spread(b, mid) ** 2 / spread(b, 72) ** 2 - 0.5) < 1e-6)
    assert(Math.abs(height(b, b.end) + b.radius) < 1e-6)
    assert.equal(state(b, 72), 1)
  }
})

test('The sophon eye vanishes before the membrane opens and engraving stays outside the film', () => {
  assert(eyeRadius(21) > 6)
  assert.equal(eyeRadius(30), 0)
  assert.equal(opening(30), 0)
  for (let t = 41; t <= 54; t += 1 / 24) {
    assert.equal(opening(t), 1)
    assert.equal(radius(t), shellRadius)
    assert(worker(t).length() > radius(t))
  }
  assert.equal(fold(67), 1)
  assert(radius(67) < 1)
})

test('The ring changes apparent scale while the probe path remains continuous', () => {
  assert(scaleAt(23) > 80 * scaleAt(16))
  assert.equal(scaleAt(27), 1)
  for (const t of [17, 25, 38]) assert(probe(t - 0.001).distanceTo(probe(t + 0.001)) < 0.1)
})

test('The street keeps its distance to the spin axis and the cylinder wall feels one g', () => {
  const w = spin(1) - spin(0)
  assert(Math.abs(4000 * w * w - 9.81) < 1e-9)
  for (let t = 0; t <= 72; t++) {
    const { x, y } = street(t)
    assert(Math.abs(Math.hypot(x, y) - 3.915) < 1e-8)
  }
})

test('The canal motion brakes, separates in stages and can be scrubbed backwards', () => {
  assert.equal(offset(1, 35).p.length(), 0)
  assert(offset(24, 35).p.length() > 0)
  const first = position('bridge', 41)
  for (let i = 0; i <= 72 * 24; i++) {
    const t = i / 24
    assert(track(t).z >= track(t - 0.1).z)
    for (const a of [390 / 844, 16 / 9]) {
      const p = director(t, a)
      assert(p.eye[1] > 0.32 && p.fov > 0 && p.fov < 160)
      assert(new Vector3(...p.eye).distanceTo(new Vector3(...p.target)) > 1)
    }
  }
  assert.deepEqual(track(60), track(72))
  assert.deepEqual(position('bridge', 41), first)
})
