type Instrument = {
  master: AudioParam
  mix: (time: number, intensity: number, playing: boolean, when?: number, rate?: number) => void
}
export type Composer = (ctx: BaseAudioContext) => Instrument | Promise<Instrument>
export class Score {
  private ctx?: AudioContext
  private synth?: Instrument
  private pending?: Promise<Instrument>
  private enabled = false
  private stopTimer?: number
  private lastMix = -1
  private disposed = false
  private compose: Composer
  constructor(compose: Composer) {
    this.compose = compose
  }

  async setEnabled(on: boolean): Promise<void> {
    if (this.disposed) return
    window.clearTimeout(this.stopTimer)
    this.enabled = on
    if (!on) {
      const ctx = this.ctx
      if (!ctx) return
      this.synth?.master.setTargetAtTime(0, ctx.currentTime, 0.055)
      this.stopTimer = window.setTimeout(() => {
        if (!this.enabled && ctx.state === 'running') void ctx.suspend()
      }, 400)
      return
    }

    const ctx = (this.ctx ??= new AudioContext())
    // Resume in the user gesture even when decoding a recorded soundtrack.
    const resume = ctx.resume()
    try {
      this.pending ??= Promise.resolve(this.compose(ctx))
      const [synth] = await Promise.all([this.pending, resume])
      this.synth = synth
    } catch (error) {
      this.pending = undefined
      this.enabled = false
      throw error
    }
    if (!this.enabled || this.disposed) return
    this.lastMix = -1
    this.synth.master.setTargetAtTime(0.82, ctx.currentTime, 0.32)
  }

  update(time: number, intensity: number, playing: boolean, rate = 1): void {
    if (!this.enabled || !this.ctx || !this.synth) return
    const now = this.ctx.currentTime
    if (now - this.lastMix < 1 / 30) return
    this.lastMix = now
    this.synth.mix(Math.max(0, time), Math.max(0, Math.min(intensity, 1)), playing, now, rate)
  }

  dispose(): void {
    window.clearTimeout(this.stopTimer)
    this.enabled = false
    this.disposed = true
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close()
  }
}
