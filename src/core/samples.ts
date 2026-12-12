// A layer is scheduled on the audio clock. Video frames set its perspective
// but never trigger individual hits. A seek crossfades to the new source phase.
export async function layer(ctx: BaseAudioContext, output: AudioNode, url: string, loop = 0) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('无法载入音轨 ' + url)
  const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
  const pan = ctx.createStereoPanner()
  const gain = ctx.createGain()
  const air = ctx.createBiquadFilter()
  air.type = 'lowpass'
  air.Q.value = -3
  pan.connect(air).connect(gain).connect(output)
  let current:
    | { source: AudioBufferSourceNode; fade: GainNode; origin: number; rate: number }
    | undefined
  function stop(when: number) {
    if (!current) return
    const { source, fade } = current
    fade.gain.cancelScheduledValues(when)
    fade.gain.setTargetAtTime(0, when, 0.005)
    source.stop(when + 0.032)
    current = undefined
  }
  function play(time: number, when: number, rate: number, level: number, balance = 0, cutoff = 19000) {
    if (!loop && time >= buffer.duration) {
      stop(when)
      return
    }
    if (!current || rate !== current.rate || Math.abs((when - current.origin) * rate - time) > 0.065) {
      const first = !current
      stop(when)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = loop > 0
      source.loopEnd = loop
      source.playbackRate.value = rate
      const fade = ctx.createGain()
      source.connect(fade).connect(pan)
      if (!first) {
        fade.gain.setValueAtTime(0, when)
        fade.gain.linearRampToValueAtTime(1, when + 0.014)
      }
      const origin = when - time / rate
      const offset = Math.max(0, time)
      source.start(Math.max(when, origin), loop ? offset % loop : offset)
      current = { source, fade, origin, rate }
      if (first) {
        gain.gain.setValueAtTime(level, when)
        pan.pan.setValueAtTime(balance, when)
        air.frequency.setValueAtTime(cutoff, when)
        return
      }
    }
    gain.gain.setTargetAtTime(level, when, 0.04)
    pan.pan.setTargetAtTime(balance, when, 0.06)
    air.frequency.setTargetAtTime(cutoff, when, 0.07)
  }
  return { play, stop }
}
