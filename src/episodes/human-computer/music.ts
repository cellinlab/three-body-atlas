import type { PerspectiveCamera } from 'three'
import { layer } from '../../core/samples'
import { smooth } from '../../core/time'
import { cx, cz, exampleX, exampleZ, landing, response, signalTime, tick } from './logic'
import { period, speed } from './courier-gait'

// All film, exploration and offline cameras listen in the same world.
// Distances are in metres. The score and mountain air stay in stereo.
export async function compose(ctx: BaseAudioContext, camera: PerspectiveCamera) {
  const master = ctx.createGain(),
    bus = ctx.createGain()
  master.gain.value = 0
  // Leave headroom for the exporter's 3 dB lift, including custom cameras
  // directly beside the drum. Only the loudest transients meet the knee.
  const safety = ctx.createWaveShaper()
  safety.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1,
      k = Math.abs(x) - 0.5
    return k <= 0 ? x : Math.sign(x) * (0.5 + 0.19 * Math.tanh(k / 0.19))
  })
  bus.connect(safety).connect(master).connect(ctx.destination)
  const load = (name: string, cycle = 0) =>
    layer(ctx, bus, import.meta.env.BASE_URL + 'audio/qin/' + name + '.mp3', cycle)
  const tracks = await Promise.all([
    load('score'),
    load('wind', 20),
    load('drum', 8),
    load('banner', 12),
    load('sleeves', 12),
    load('relay', tick * 8),
    load('hooves', period * 16),
    load('pass'),
    load('breath', 13),
  ])
  const [score, wind, drum, banner, sleeves, relay, hooves, pack, breath] = tracks
  const relayTime = signalTime(landing.col, landing.row)
  const relayX = cx(landing.col),
    relayZ = cz(landing.row)
  let running = false
  function mix(t: number, _intensity: number, playing: boolean, when = ctx.currentTime, rate = 1) {
    if (!playing) {
      if (running) for (const track of tracks) track.stop(when)
      running = false
      return
    }
    const { x, y, z } = camera.position
    const right = camera.matrixWorld.elements
    const distance = (a: number, b: number, c: number) => Math.hypot(a - x, b - y, c - z)
    const pan = (a: number, b: number, c: number) =>
      (0.66 * ((a - x) * right[0] + (b - y) * right[1] + (c - z) * right[2])) /
      Math.max(1, distance(a, b, c))
    const level = 1 - smooth(69.4, 72, t)
    if (running) bus.gain.setTargetAtTime(level, when, 0.022)
    else bus.gain.setValueAtTime(level, when)
    running = true
    const height = smooth(50, 840, y)
    const carry = distance(relayX, 1.65, relayZ)
    const dt = t - relayTime
    const read = (1 - smooth(4, 19, carry)) * (smooth(-1.3, -0.3, dt) - smooth(1.21, 1.72, dt))
    score.play(t, when, rate, 0.7 - 0.18 * read)
    wind.play(
      t + 1.7,
      when,
      rate,
      0.168 + 0.053 * height - 0.115 * (smooth(7, 8.68, t) - smooth(9.6, 11.4, t))
    )
    // The first wave leaves the platform at second nine. Only shift the
    // delay while audible, so a cut to the aerial view doesn't reschedule
    // hundreds of metres of silent drum tails.
    const d = distance(-4.4, 15.05, -5.748)
    const near = 1 / (1 + Math.pow(Math.max(0, d - 6) / 12, 1.32))
    drum.play(
      t - 9 - Math.min(d, 330) / 340,
      when,
      rate,
      (0.9 - 0.38 * smooth(63, 67, t)) * near,
      pan(-4.4, 15.05, -5.748),
      1100 + 15800 * near
    )
    const flag = distance(exampleX, 1.65, exampleZ)
    const inRanks =
      (1 - smooth(8, 39, y)) *
      smooth(40, 53, Math.abs(x)) *
      (1 - smooth(2998, 3040, Math.max(Math.abs(z), Math.abs(x))))
    const standard =
      1 -
      smooth(
        4,
        32,
        Math.min(
          distance(39 * Math.sign(x), 9, Math.round(z / 55) * 55),
          distance(x < 0 ? -9 : 9, 21, -8)
        )
      )
    const hush = smooth(7.25, 8.34, t) - smooth(9.93, 11.17, t)
    banner.play(
      t,
      when,
      rate,
      (0.075 * (1 - height) + 0.31 * standard + 0.1 * inRanks) * (1 - 0.78 * hush)
    )
    // The two groups are kilometres apart. Reuse the paired cloth takes
    // at 6.00 / 6.87, matching the response delay at the final carry.
    if (carry < 20 && dt > -1.4 && dt < 1.8) {
      const speedup = 0.87 / response
      sleeves.play(6 + dt * speedup, when, rate * speedup, 0.43 * read, pan(relayX, 1.6, relayZ))
    } else {
      sleeves.play(t + 1, when, rate, 0.31 * (1 - smooth(4, 20, flag)), pan(exampleX, 1.6, exampleZ))
    }
    const active = smooth(9, 15, t) * (1 - smooth(56, 69, t))
    relay.play(t - 9, when, rate, inRanks * (0.08 + 0.31 * active))
    const riderZ = (38 - t) * speed
    const rider = distance(29, 1.1, riderZ)
    const adjacent = distance(-29, 1.1, -riderZ)
    const front = 1 - smooth(5, 40, rider)
    const far = 1 - smooth(6, 87, Math.min(rider, adjacent))
    const side = pan(29, 1.1, riderZ)
    hooves.play(t, when, rate, 0.41 * front + 0.095 * far, side, 2400 + 10200 * front)
    pack.play(t - 29.8, when, rate, 0.372 * far)
    breath.play(t, when, rate, 0.35 * front, side)
  }
  return { master: master.gain, mix }
}
