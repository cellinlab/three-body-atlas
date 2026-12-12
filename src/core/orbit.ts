import { clamp } from './time'
import type { View } from './types'

export function orbit(canvas: HTMLCanvasElement, redraw: () => void) {
  const view: View = { yaw: 0, pitch: 0, zoom: 1 }
  const pointers = new Map<number, PointerEvent>()
  function reset() {
    view.yaw = view.pitch = 0
    view.zoom = 1
    redraw()
  }
  function zoom(factor: number) {
    view.zoom = clamp(view.zoom * factor, 0.15, 3.8)
    redraw()
  }
  const span = () => {
    const [a, b] = Array.from(pointers.values())
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  let moved = false,
    lastTap = 0
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    moved = pointers.size > 1
  }
  canvas.onpointermove = (e) => {
    const prev = pointers.get(e.pointerId)
    if (!prev) return
    const dist = pointers.size > 1 ? span() : 0
    pointers.set(e.pointerId, e)
    if (dist) {
      zoom(dist / span())
    } else {
      const dx = e.clientX - prev.clientX,
        dy = e.clientY - prev.clientY
      const amount = 3.5 / Math.min(canvas.clientWidth, canvas.clientHeight)
      view.yaw -= dx * amount
      view.pitch = clamp(view.pitch - dy * amount, -1.5, 1.5)
      moved = moved || Math.abs(dx) + Math.abs(dy) > 1
      redraw()
    }
  }
  canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (moved) return
    if (e.timeStamp - lastTap < 340 && lastTap) reset()
    lastTap = e.timeStamp
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(e.deltaY * (e.deltaMode ? 0.035 : 0.0011)))
  }
  return { view, reset }
}
