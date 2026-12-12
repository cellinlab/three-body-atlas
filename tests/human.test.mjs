import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { director, subject } from '../src/episodes/human-computer/camera.ts'
import { contacts, hoofPose, period, speed } from '../src/episodes/human-computer/courier-gait.ts'
import * as logic from '../src/episodes/human-computer/logic.ts'

test('All 65,536 byte pairs produce the exact sum and 40 correctly wired and encoded gates', () => {
  const word = new Array(40)
  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      let count = 0
      const sum = logic.add(a, b, (i, code) => {
        if (i !== count++) assert.fail('Out-of-order gate ' + i)
        word[i] = code
      })
      assert.equal(sum, a + b)
      assert.equal(count, 40)
      for (let bit = 0; bit < 8; bit++) {
        const mask = (1 << bit) - 1
        const carry = ((a & mask) + (b & mask)) >> bit
        const x = (a >> bit) & 1,
          y = (b >> bit) & 1
        const p = x ^ y,
          g = x & y,
          h = p & carry
        const inputs = [2 * x + y, 2 * x + y, 2 * p + carry, 2 * p + carry, 2 * g + h]
        const outputs = [p, g, ((a + b) >> bit) & 1, h, g | h]
        for (let j = 0; j < 5; j++) {
          const code = word[5 * bit + j],
            flags = 2 * inputs[j] + outputs[j]
          const population = (flags >> 2) + ((flags >> 1) & 1) + (flags & 1)
          if (code !== 80 * population + flags) assert.fail(`${a}+${b} bit ${bit} gate ${j}`)
        }
      }
    }
  }
})

test('The drum wave reaches each adder before input, reaction and output propagate in order', () => {
  const data = logic.createLogic()
  assert.equal(data.length, 10_000_000)
  assert(logic.response > logic.raise + 0.055)
  assert(logic.tick > logic.response + logic.raise)
  for (const [col, block] of [
    [0, 0],
    [1249, 49],
    [1250, 50],
    [2499, 99],
  ]) {
    const first = 40 * block
    const wave = 9 + Math.hypot(logic.cx(col) + 4.4, 13.4, logic.cz(first) + 5.748) / 340
    logic.add(...logic.operands(col, block), (j, code) => {
      const row = first + j,
        index = row * logic.columns + col
      const t = logic.signalTime(col, row)
      assert(Math.abs(t - wave - j * logic.tick) < 1e-10)
      assert(t + logic.response + logic.raise < 72)
      assert.equal(data[index], code)
      for (let role = 0; role < 3; role++) {
        const level = (dt) => logic.gateLevel(data, index, role, t + dt)
        const delay = role === 2 ? logic.response : role * 0.055
        const idle = logic.startBlack(col, row),
          flag = (code >> (2 - role)) & 1
        assert.equal(level(delay - 0.001), idle)
        assert(Math.abs(level(delay + logic.raise / 2) - (idle + flag) / 2) < 1e-10)
        assert.equal(level(delay + logic.raise + 0.001), flag)
      }
    })
  }
})

test('The three demonstrators show all AND cases and the output waits for the inputs', () => {
  const state = (t) => [0, 1, 2].map((k) => logic.demonstration(t, k))
  const choices = logic.status('demo', 0, new Uint8Array()).choices
  assert.deepEqual(
    choices.map((c) => c.name),
    ['00', '01', '11', '10']
  )
  for (const { name, time } of choices) {
    const [a, b] = name.split('').map(Number)
    assert.deepEqual(state(time), [a, b, a & b])
    assert.deepEqual(state(time + 12), state(time))
  }
  assert.deepEqual(state(17.62), [1, 1, 0])
  assert.deepEqual(state(18.45), [1, 1, 1])
})

test('Gate centers round-trip across square boundaries and the central avenue stays clear', () => {
  for (const col of [0, 24, 25, 1249, 1250, 2474, 2475, 2499]) {
    for (const row of [0, 39, 40, 1999, 2000, 3999]) {
      const i = row * logic.columns + col
      assert.equal(logic.closestGate(logic.cx(col), logic.cz(row)), i)
      assert.equal(logic.gateIndex(logic.gateKey(i)), i)
    }
  }
  for (const [x, z] of [
    [0, 0],
    [-46, 210],
    [46, 0],
    [3001, 0],
    [-3001, 0],
    [60, 3001],
    [60, -3001],
  ]) {
    assert.equal(logic.closestGate(x, z), -1)
  }
  for (const id of ['gate:-1', 'gate:10000000', 'gate:1.5', 'tower'])
    assert.equal(logic.gateIndex(id), -1)
})

test('All four hooves stay planted without world-space sliding and clear the ground on recovery', () => {
  contacts.forEach((start, leg) => {
    const contact = hoofPose(start, leg)
    for (let i = 0; i <= 100; i++) {
      const p = i / 100,
        foot = hoofPose(start + p, leg)
      assert(foot.y >= -1e-10)
      if (i <= 22) {
        assert.equal(foot.y, 0)
        assert.equal(foot.x, contact.x)
        assert(Math.abs(foot.z - contact.z - speed * period * p) < 1e-10)
      }
    }
    assert(hoofPose(start + 0.56, leg).y > 0.4)
  })
})

test('Landscape and portrait cameras move continuously between editorial cuts', () => {
  const cuts = new Set([5, 8, 11, 23, 31, 43, 49, 66])
  for (const aspect of [16 / 9, 390 / 844]) {
    for (let frame = 1; frame <= 72 * 24; frame++) {
      const t = frame / 24,
        pose = director(t, aspect)
      assert(pose.eye[1] > 0 && pose.fov > 0 && pose.fov < 180)
      if (cuts.has(t)) continue
      const before = director((frame - 1) / 24, aspect)
      // Only the overhead shot accelerates exponentially. At 24 fps the
      // 7 s rise and 6.42 s descent have different bounds on travel per frame.
      const limit = t >= 49 && t < 66 ? (t < 56 ? 0.037 : 0.071) : 0.02
      const distance = Math.hypot(...pose.eye.map((v, i) => v - pose.target[i]))
      assert(distance > 0.1)
      assert(Math.abs(pose.fov - before.fov) < 1)
      for (const key of ['eye', 'target']) {
        assert(
          Math.hypot(...pose[key].map((v, i) => v - before[key][i])) < 0.75 + limit * distance,
          key + ' at ' + t
        )
      }
    }
  }
})

test('The overhead view holds the entire square and follows a real carry down to eye level', () => {
  const { col, row } = logic.landing
  const id = logic.gateKey(row * logic.columns + col)
  const start = logic.signalTime(col, row)
  const data = logic.createLogic()
  assert.equal(subject(start), id)
  assert.equal(subject(65.95), id)
  assert.match(logic.status(id, start - 0.01, data).detail, /待命/)
  assert.match(logic.status(id, start + 0.5, data).detail, /入 1 0 → 等待/)
  assert.match(logic.status(id, 64.9, data).detail, /214 \+ 137 = 351.*入 1 0 → 1/)

  const face = new Vector3(logic.cx(col), 1.66, logic.cz(row) + logic.memberZ[2])
  for (const aspect of [16 / 9, 1, 390 / 844]) {
    assert.deepEqual(director(56, aspect), director(57.4, aspect))
    const camera = new PerspectiveCamera(58, aspect, 0.04, 42000)
    let previous
    let height = Infinity
    for (let f = 49 * 24; f < 66 * 24; f++) {
      const t = f / 24
      const pose = director(t, aspect)
      camera.position.fromArray(pose.eye)
      camera.fov = pose.fov
      camera.lookAt(...pose.target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      if (previous) assert(previous.angleTo(camera.quaternion) < 0.075, 'camera flipped at ' + t)
      previous = camera.quaternion.clone()
      if (t < 56) continue
      if (t === 56) {
        assert(camera.getWorldDirection(new Vector3()).y < -0.999999)
        for (const x of [-3180, 3180])
          for (const z of [-3180, 3180]) {
            const p = new Vector3(x, 0, z).project(camera)
            assert(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.91, 'perimeter cropped')
          }
      }
      const p = face.clone().project(camera)
      assert(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.6 && p.z < 1 && p.z > -1)
      assert(pose.eye[1] <= height + 0.0001)
      height = pose.eye[1]
      // The row in front holds a white flag just over two metres to the north.
      if (height < 2.8) assert(pose.eye[2] > face.z - 2.28, 'lens hit the preceding flag')
    }
    assert(camera.position.distanceTo(face) < 1.75)
  }
})

test('Totals only become available after the final carry and are read back from output flags', () => {
  const data = logic.createLogic()
  let max = 0
  for (let block = 0; block < 100; block++)
    for (let col = 0; col < logic.columns; col++) {
      const at = logic.signalTime(col, 40 * block + 39) + logic.response + logic.raise
      max = Math.max(max, at)
      const [a, b] = logic.operands(col, block)
      assert.equal(logic.result(data, col, block, at - 0.001), null)
      assert.equal(logic.result(data, col, block, at), a + b)
    }
  assert(max < 72)
  const before = logic.result(data, 0, 0, 72)
  data[39 * logic.columns] ^= 1
  assert.equal(logic.result(data, 0, 0, 72), before ^ 256)
})
