import { randomSource, smooth } from '../../core/time.ts'

import { leadPhase, contacts, phase, period } from './courier-gait.ts'

// A small bank of detuned string partials, bronze resonances, wind and an
// asymmetric drum pulse. Absolute time also drives the offline clip mixer.
export function compose(ctx: BaseAudioContext) {
  const master = ctx.createGain(),
    bus = ctx.createGain()
  master.gain.value = 0
  bus.connect(master).connect(ctx.destination)
  const rng = randomSource(151)
  function tone(hz: number, pan: number, partials: number[]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      side = ctx.createStereoPanner()
    gain.gain.value = 0
    osc.frequency.value = hz
    osc.setPeriodicWave(
      ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials))
    )
    side.pan.value = pan
    osc.connect(gain).connect(side).connect(bus)
    osc.start()
    return gain.gain
  }
  const strings = [43.65, 65.4, 87.3, 98, 130.81, 174.61, 196, 261.63, 293.66, 392].map((hz, i) =>
    [1, 0.997].map((s, j) =>
      tone(s * hz, (j ? -0.6 : 0.6) * (i < 3 ? 0.3 : 1), [0, 1, 0.23, 0.1, 0.055, 0.08, 0.03, 0.01])
    )
  )
  const gong = [73.42, 145, 218.6, 308.3, 457, 697].map((hz, i) =>
    tone(hz, i % 2 ? -0.24 : 0.24, [0, 1, 0.14, 0.04])
  )
  const drum = tone(51, 0, [0, 1, 0.53, 0.29, 0.08, 0.05, 0.025])
  const knock = tone(127, 0.18, [0, 1, 0.38, 0.27, 0.18, 0.12, 0.14, 0.08, 0.09, 0.07, 0.04])
  const air = ctx.createBuffer(2, ctx.sampleRate * 5, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const a = air.getChannelData(c)
    for (let j = 0; j < a.length; j++) a[j] = rng() * 2 - 1
  }
  const wind = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    level = ctx.createGain()
  wind.buffer = air
  wind.loop = true
  filter.type = 'lowpass'
  filter.frequency.value = 620
  wind.connect(filter).connect(level).connect(bus)
  wind.start()
  const chords = [
    [0, 1, 2, 5],
    [0, 2, 4, 6],
    [1, 3, 4, 7],
    [0, 2, 4, 7],
    [0, 2, 5, 6, 8],
    [0, 1, 4, 5, 7, 9],
    [0, 2, 4, 5],
  ]
  function mix(t: number, intensity: number, playing: boolean, now = ctx.currentTime) {
    const send = (a: AudioParam, v: number, s = 0.06) => a.setTargetAtTime(v, now, s)
    const bar = Math.min(6, Math.floor(t / 10))
    const f = smooth(7, 10, t % 10)
    send(bus.gain, (playing ? 0.86 : 0.1) * (1 - smooth(68, 72, t)), 0.09)
    strings.forEach((pair, i) => {
      const on =
        (chords[bar].includes(i) ? 1 - f : 0) + (chords[Math.min(6, bar + 1)].includes(i) ? f : 0)
      const weight = (i < 3 ? 0.073 : 0.027) * (0.68 + 0.57 * intensity)
      pair.forEach((gain, j) => send(gain, weight * on * (1 + 0.13 * Math.sin(t * 0.8 + j + i)), 0.19))
    })
    const hit = [0, 9, 17, 23, 31, 43, 49, 58, 66].filter((x) => x <= t).pop() ?? 0
    gong.forEach((g, i) =>
      send(g, (0.113 / (1 + 0.35 * i)) * Math.exp(-(t - hit) * (0.55 + 0.08 * i)), 0.038)
    )
    const trot = t >= 31 && t < 43
    const decay = trot
      ? period * Math.min(...contacts.map((offset) => phase(t / period + leadPhase - offset)))
      : (t + 7) % 2
    send(drum, (trot ? 0.127 : t < 9 ? 0 : 0.21) * Math.exp(-decay * (trot ? 24 : 8)), 0.014)
    send(knock, (trot ? 0.092 : t < 9 ? 0 : 0.115) * Math.exp(-decay * 34), 0.012)
    send(level.gain, 0.13 + 0.09 * intensity + 0.041 * Math.sin(t * 0.83), 0.1)
    send(filter.frequency, 610 + intensity * 580 + 180 * Math.sin(t * 0.57), 0.22)
  }
  return { master: master.gain, mix }
}
