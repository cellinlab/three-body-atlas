// Original ambient score in D minor. Each voicing shares tones with its
// neighbours. The first MIDI note is the bass, the last is the distant bell.
const chords = [
  [38, 50, 57, 60, 64, 65, 81], // Dm9
  [34, 53, 57, 62, 64, 65, 76], // Bbmaj7(#11)
  [41, 53, 57, 60, 64, 67, 79], // Fmaj9
  [36, 48, 55, 60, 62, 67, 74], // Csus2
  [31, 50, 53, 57, 58, 62, 81], // Gm9
  [34, 53, 57, 60, 62, 65, 77], // Bbmaj9
]
const bar = 12
const smooth = (x: number) => x * x * (3 - 2 * x)

// A short pre-delay and decorrelated stereo tails give the bells space.
// This is synthesized once at audio unlock, with no downloaded impulse.
function hall(ctx: BaseAudioContext) {
  let seed = 647
  const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 4), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c)
    for (let i = Math.ceil(ctx.sampleRate * 0.038); i < data.length; i++) {
      const t = i / ctx.sampleRate - 0.038
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      data[i] = (seed / 2147483648 - 1) * Math.min(1, t * 15) * Math.exp(-1.55 * t)
    }
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = ir
  return reverb
}

export function orchestra(ctx: BaseAudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // Fade the wet tail along with the dry signal as the last shot ends.
  const scene = ctx.createGain()
  scene.connect(master)
  const colour = ctx.createBiquadFilter()
  colour.type = 'lowpass'
  colour.Q.value = -3
  colour.frequency.value = 900
  colour.connect(scene)
  const wet = ctx.createGain()
  wet.gain.value = 0.35
  colour.connect(hall(ctx)).connect(wet).connect(scene)

  // One fixed bank of voices. Moving the playhead remixes existing tones
  // instead of scheduling a backlog of events or changing pitch mid-note.
  const wave = (partials: number[]) =>
    ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials))
  const bass = wave([0, 1, 0.39, 0.16, 0.055])
  const strings = wave([0, 1, 0.22, 0.16, 0.05, 0.065, 0.025, 0.018])
  const glass = wave([0, 1, 0.035, 0.065, 0, 0.14, 0, 0.05])
  const notes = [...new Set(chords.flat())]
  const voices = notes.map((note) => {
    const low = note < 48
    const high = note >= 72
    const level = ctx.createGain()
    level.gain.value = 0
    level.connect(colour)
    for (const side of low || high ? [0] : [-1, 1]) {
      const tone = ctx.createOscillator()
      tone.frequency.value = 440 * 2 ** ((note - 69) / 12)
      tone.detune.value = side * (1.25 + (note % 5) * 0.35)
      tone.setPeriodicWave(low ? bass : high ? glass : strings)
      const pan = ctx.createStereoPanner()
      pan.pan.value = high ? Math.sin(note * 2) * 0.76 : side * 0.68
      tone.connect(pan).connect(level)
      tone.start()
    }
    return { note, low, high, gain: level.gain }
  })

  // Low C and G punctuate the two camera transitions. The upper string
  // partials decay faster than the resonant body, like a felted pluck.
  const body = wave([0, 1, 0.69, 0.36, 0.17, 0.07])
  const attack = wave([0, 0, 0, 0.4, 0.7, 0.14, 0.3, 0.17, 0, 0.11, 0, 0.06])
  const accents = [
    { start: 34, note: 24, strength: 0.18 },
    { start: 48, note: 31, strength: 0.25 },
  ].map(({ start, note, strength }) => {
    function pluck(timbre: PeriodicWave, cents: number) {
      const level = ctx.createGain()
      level.gain.value = 0
      const tone = ctx.createOscillator()
      tone.frequency.value = 440 * 2 ** ((note - 69) / 12)
      tone.detune.value = cents
      tone.setPeriodicWave(timbre)
      tone.connect(level).connect(colour)
      tone.start()
      return level.gain
    }
    return { start, strength, bass: pluck(body, 0), overtones: pluck(attack, 3.5) }
  })

  // Offline exports schedule each frame with an explicit audio time.
  function mix(seconds: number, intensity: number, playing: boolean, now = ctx.currentTime) {
    const index = Math.floor(seconds / bar) % chords.length
    const current = chords[index]!
    const next = chords[(index + 1) % chords.length]!
    const beat = seconds % bar
    const fade = smooth(Math.max(0, (beat - bar + 5) / 5))
    const motion = playing ? intensity : 0
    const depth = playing ? 0.68 + motion * 0.32 : 0.18
    const remaining = Math.max(0, Math.min(1, (71.7 - seconds) / 7.7))
    scene.gain.setTargetAtTime(smooth(remaining), now, 0.055)

    for (const { start, strength, bass, overtones } of accents) {
      const age = seconds - start
      const impulse = playing && age >= 0 && age < 8 ? strength : 0
      bass.setTargetAtTime(impulse * Math.exp(-Math.max(0, age) * 0.94), now, 0.026)
      overtones.setTargetAtTime(impulse * 0.52 * Math.exp(-Math.max(0, age) * 5), now, 0.016)
    }
    colour.frequency.setTargetAtTime(1100 + motion * 1900, now, 0.4)

    for (const { note, low, high, gain } of voices) {
      let amplitude = 0
      if (high) {
        const age = beat - 1.6 - (index % 3) * 0.85
        if (playing && current.includes(note) && age > 0) {
          amplitude = 0.046 * Math.min(1, age * 6) * Math.exp(-age * 0.57)
        }
      } else {
        const weight = (current.includes(note) ? 1 - fade : 0) + (next.includes(note) ? fade : 0)
        const breath = 0.86 + 0.14 * Math.sin(seconds * (0.25 + note * 0.004) + note)
        amplitude = weight * (low ? 0.16 : 0.041 * breath)
      }
      gain.setTargetAtTime(amplitude * depth, now, high ? 0.06 : 0.21)
    }
  }
  return { master: master.gain, mix }
}
