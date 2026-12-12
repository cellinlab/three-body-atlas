import { WebGLRenderer } from 'three'
import { catalog } from './episodes/catalog'

// Only imported by the local export script. Web Audio and the 3D camera
// advance on the same clock, even if a frame takes a long time to render.
export async function prepare(slug: string, width: number, height: number, rate: number) {
  const film = catalog.find((ep) => ep.id === slug)?.film
  if (!film) throw new Error('Episode unavailable: ' + slug)
  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  const exhibit = await film.load()
  const frames = Math.round(film.duration * rate)
  const audio = new OfflineAudioContext(2, Math.round((48000 * frames) / rate), 48000)
  const synth = exhibit.compose(audio)
  synth.master.setTargetAtTime(0.82, 0, 0.32)
  const view = { yaw: 0, pitch: 0, zoom: 1 }
  return {
    frames,
    frame(i: number) {
      if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost during export')
      const t = i / rate
      const power = exhibit.frame(t, width / height, view, height)
      synth.mix(t, power, true, t)
      renderer.render(exhibit.scene, exhibit.camera)
      return renderer.domElement.toDataURL('image/jpeg', 0.965).split(',')[1]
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
