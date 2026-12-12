import type { PerspectiveCamera } from 'three'
import type { Composer } from '../core/score'
import { layer } from '../core/samples.ts'
import { smooth } from '../core/time.ts'

export function soundtrack(id: string, camera?: PerspectiveCamera): Composer {
  return async (ctx) => {
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const load = (name: string, loop = 0) =>
      layer(ctx, master, import.meta.env.BASE_URL + 'audio/' + name + '.mp3', loop)
    const surface = ['blue', 'canal', 'universe-647'].includes(id)
    const [music, waves, wind] = await Promise.all([
      load('atlas/' + id),
      surface ? load('atlas/water', 48) : null,
      surface ? load('qin/wind', 20) : null,
    ])
    return {
      master: master.gain,
      mix(t, _intensity, playing, when = ctx.currentTime, rate = 1) {
        if (!playing) {
          music.stop(when)
          wind?.stop(when)
          waves?.stop(when)
          return
        }
        music.play(t, when, rate, 0.84)
        if (!waves || !wind) return
        const end = 1 - smooth(69, 72, t)
        const height = Math.abs(camera?.position.y ?? 0)
        const near = 1 / (1 + height / 49)
        const shore = id === 'canal'
        const garden = id === 'universe-647'
        const air = garden ? 1 - smooth(39, 48, t) : shore ? 1 : smooth(29, 32, t) - smooth(42, 46, t)
        const time = shore || garden ? t : t - 27
        const level = shore
          ? 0.135 + 0.16 * (smooth(49, 52, t) - smooth(53, 59, t))
          : garden
          ? 0.19
          : 0.11
        waves.play(time, when, rate, level * near * end * air, -0.12, 2000 + near * 13900)
        wind.play(t, when, rate, 0.13 * end * air, 0.08)
      },
    }
  }
}
