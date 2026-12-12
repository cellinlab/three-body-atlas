import { Vector3, type PerspectiveCamera } from 'three'
import { layer } from '../../core/samples'
import { smooth } from '../../core/time'
import { relic } from './monument-instrument'
import { air, drift, rise } from './physics'

// The plateau and the building share air, the music doesn't. Each source
// uses the film clock so a seek into the middle of a fracture keeps its tail.
export async function compose(ctx: BaseAudioContext, camera: PerspectiveCamera) {
  const master = ctx.createGain()
  master.gain.value = 0
  const bus = ctx.createWaveShaper()
  // Reserve headroom for the exporter's 3 dB gain on close passes.
  bus.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1
    return Math.abs(x) < 0.49
      ? x
      : Math.sign(x) * (0.49 + 0.185 * Math.tanh((Math.abs(x) - 0.49) / 0.185))
  })
  bus.connect(master).connect(ctx.destination)
  const load = (path: string, loop = 0) =>
    layer(ctx, bus, import.meta.env.BASE_URL + 'audio/' + path + '.mp3', loop)
  const tracks = await Promise.all([
    load('syzygy/alignment'),
    load('syzygy/fault'),
    load('syzygy/scree'),
    load('qin/wind', 20),
    load('qin/banner', 12),
    load('qin/relay', 9.52),
    load('syzygy/bronze'),
  ])
  const [score, fault, scree, wind, banner, fabric, bronze] = tracks
  const source = new Vector3(),
    right = new Vector3()
  let running = false
  function mix(t: number, _intensity: number, playing: boolean, when = ctx.currentTime, rate = 1) {
    if (!playing) {
      if (running) for (const track of tracks) track.stop(when)
      running = false
      return
    }
    running = true
    const { x, y, z } = camera.position
    const atmosphere = air(t) * (1 - smooth(400, 2400, y))
    const grit = smooth(8, 10, t) - smooth(12, 14, t)
    const lifting = smooth(11, 14, t) - smooth(17, 22, t)
    const surge = smooth(17, 25, t) - smooth(34, 41, t)
    const inRanks =
      (1 - smooth(4, 28, Math.abs(y - rise(t) - 1.3))) *
      smooth(34, 49, Math.abs(x)) *
      (1 - smooth(3000, 3060, Math.max(Math.abs(x), Math.abs(z))))
    score.play(t, when, rate, 0.602 - 0.102 * surge)
    wind.play(t + 3.7, when, rate, atmosphere * (0.18 + 0.077 * grit + 0.25 * surge))
    banner.play(t + 2.3, when, rate, atmosphere * (0.07 + 0.06 * inRanks + 0.127 * lifting))
    fabric.play(t + 0.84, when, rate, atmosphere * inRanks * (0.074 + 0.206 * lifting))

    right.setFromMatrixColumn(camera.matrixWorld, 0)
    // The pivot creaks once in its bearings, then resonates in free fall.
    const instrument = relic(t).sub(camera.position)
    const range = instrument.length()
    const sweep = right.dot(instrument) / Math.max(5, range)
    const pass = t < 20 ? t - 7 : t - 29
    const level = (smooth(0, 0.18, pass) - smooth(6.8, 8, pass)) / (1 + (range / 24) ** 1.7)
    bronze.play(t < 20 ? pass : pass + 8, when, rate, atmosphere * 0.237 * level, 0.64 * sweep)

    // The low rumble reaches past the edges of the tower. Loose gravel is
    // brighter and more directional nearby, then recedes with the debris.
    drift(rise(t, 22), source)
    source.y += 12
    source.sub(camera.position)
    const distance = source.length()
    const pan = right.dot(source) / Math.max(24, distance)
    const near = 1 / (1 + (distance / 105) ** 1.43)
    fault.play(t - 7, when, rate, atmosphere * (0.16 + 0.58 * near), pan * 0.33, 550 + 4900 * near)
    scree.play(
      t - 7,
      when,
      rate,
      atmosphere * (0.034 + 0.387 * near + 0.14 * grit),
      pan * 0.51,
      1220 + 13400 * near
    )
  }
  return { master: master.gain, mix }
}
