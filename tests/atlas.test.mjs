import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { catalog } from '../src/episodes/catalog.ts'
import { clock, chapterAt } from '../src/core/time.ts'
import { count, createFleet, shipAt, eventTime, departure } from '../src/episodes/droplet/fleet.ts'
import { vesselGeometry } from '../src/episodes/droplet/vessel.ts'

test('Each available episode has its own loader and a complete chapter timeline', () => {
  assert.equal(new Set(catalog.map((e) => e.id)).size, catalog.length)
  for (const { film } of catalog) {
    if (!film) continue
    assert.equal(typeof film.load, 'function')
    assert.equal(film.chapters[0].start, 0)
    film.chapters.forEach(({ start }, i) => {
      assert(start < film.duration)
      assert.equal(chapterAt(film.chapters, start), i)
      if (i) assert.equal(chapterAt(film.chapters, start - 0.01), i - 1)
    })
    assert.equal(chapterAt(film.chapters, film.duration), film.chapters.length - 1)
  }
  assert.equal(clock(72), '01:12')
})
test('The formation has 2000 unique positions and two departures', () => {
  const points = Array.from({ length: count }, (_, i) => shipAt(i).toArray().join(','))
  assert.equal(new Set(points).size, 2000)
  const times = points.map((_, i) => eventTime(i))
  assert.equal(times.filter(Number.isFinite).length, 1998)
  assert.equal(times[0], 34)
  assert(times[1997] < 58)
  assert(departure(59) > departure(50))
})
test('The baseline and medium LODs have the same size and carry finite vertex data', () => {
  for (const detail of [false, true]) {
    const g = vesselGeometry(detail)
    g.computeBoundingBox()
    const d = g.boundingBox.getSize(new T.Vector3())
    assert(Math.abs(d.z - 1) < 1e-6 && Math.abs(d.x - 0.31) < 1e-6 && Math.abs(d.y - 0.16) < 1e-6)
    for (const key of ['position', 'normal', 'color'])
      assert(g.attributes[key].array.every(Number.isFinite))
    assert(g.attributes.position.count / 3 <= (detail ? 6000 : 140))
    g.dispose()
  }
})
test('Seeking back recreates the visible instancing buffers without accumulating events', () => {
  const fleet = createFleet(new T.Texture())
  const camera = new T.PerspectiveCamera()
  camera.position.set(1, 0.5, 43)
  function seek(t) {
    fleet.update(t, camera, 941)
    return fleet.group.children
      .filter((o) => o.isInstancedMesh)
      .map((o) => o.instanceMatrix.array.slice(0, o.count * 16))
  }
  seek(17)
  assert.equal(fleet.liveCount(), 2000)
  const mid = seek(46.2)
  assert(fleet.liveCount() > 2 && fleet.liveCount() < 2000)
  seek(59)
  assert.equal(fleet.liveCount(), 2)
  assert.deepEqual(seek(46.2), mid)
  seek(28)
  assert.equal(fleet.liveCount(), 2000)
})
