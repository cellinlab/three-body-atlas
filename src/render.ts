import { WebGLRenderer } from 'three'
import { catalog } from './episodes/catalog'
import { clipPose, type Clip } from './core/clip'

interface RenderOptions {
  slug: string
  width: number
  height: number
  fps: number
  start: number
  end?: number
  pose?: Clip['pose']
  motion?: Clip['motion']
}

// The video frame and the score both use absolute story time, while scheduled
// Web Audio events must be relative to the start of this particular clip.
export async function prepare({ slug, width, height, fps, start, end, pose, motion }: RenderOptions) {
  const film = catalog.find((ep) => ep.id === slug)?.film
  if (!film) throw new Error('该剧集尚未制作')
  const stop = end ?? film.duration
  if (start < 0 || stop > film.duration || (stop - start) * fps < 1 - 1e-8)
    throw new Error('请在本集时长内选择至少一帧画面')
  const frames = Math.round((stop - start) * fps)
  const duration = frames / fps
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  const exhibit = await film.load()
  const audio = new OfflineAudioContext(2, Math.round(48000 * duration), 48000)
  const synth = await exhibit.compose(audio)
  const fade = Math.min(duration * 0.2, 0.09)
  synth.master
    .setValueAtTime(0, 0)
    .linearRampToValueAtTime(0.82, fade)
    .setValueAtTime(0.82, duration - fade)
    .linearRampToValueAtTime(0, duration - 1 / 48000)
  const clip = { pose, motion, start, end: stop }
  return {
    frames,
    frame(i: number) {
      const local = i / fps
      const t = start + local
      const power = exhibit.frame(t, width / height, { pose: clipPose(clip, t) }, height, renderer)
      synth.mix(t, power, true, local)
      renderer.render(exhibit.scene, exhibit.camera)
      const encoded = renderer.domElement.toDataURL('image/jpeg', 0.965)
      if (renderer.getContext().isContextLost() || !encoded.startsWith('data:image/jpeg;base64,'))
        throw new Error('图形设备暂时不可用，请降低导出分辨率')
      return encoded.split(',')[1]
    },
    async audio() {
      const buffer = await audio.startRendering()
      const result = new Int16Array(buffer.length * 2)
      for (let c = 0; c < 2; c++)
        buffer.getChannelData(c).forEach((x, i) => {
          result[i * 2 + c] = Math.round(Math.min(1, Math.max(-1, x)) * 32767)
        })
      const a = new Uint8Array(result.buffer)
      let binary = ''
      for (let i = 0; i < a.length; i += 32768)
        binary += String.fromCharCode(...a.subarray(i, i + 32768))
      exhibit.dispose()
      renderer.dispose()
      return btoa(binary)
    },
  }
}
