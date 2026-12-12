import { MathUtils, Spherical, Vector2, Vector3 } from 'three'

export type Pose = {
  eye: [number, number, number]
  target: [number, number, number]
  fov: number
}

interface Hooks {
  take: (detach?: boolean) => void
  pick: (ndc: Vector2) => boolean
  reset: () => void
  changed: () => void
  enabled: () => boolean
}

const minRadius = 0.002,
  maxRadius = 28000
const radius = (r: number) => MathUtils.clamp(r, minRadius, maxRadius)
const up = new Vector3(0, 1, 0)
function read(pose: Pose) {
  const center = new Vector3(...pose.target)
  const orbit = new Spherical().setFromVector3(new Vector3(...pose.eye).sub(center)).makeSafe()
  orbit.radius = radius(orbit.radius)
  return { center, orbit, fov: pose.fov }
}

interface Flight {
  from: ReturnType<typeof read>
  to: ReturnType<typeof read>
  elapsed: number
  duration: number
  rise: number
}

export function createNavigator(canvas: HTMLCanvasElement, hooks: Hooks) {
  const controller = new AbortController()
  const { signal } = controller
  const options = { signal, passive: false }
  const touches = new Map<number, Vector2>()
  const keys = new Set<string>()
  const start = new Vector2()
  const previousBlank = new Vector2()
  const lastCenter = new Vector2()
  let lastSpan = 0,
    lastBlankTime = -Infinity,
    gestureScale = 0
  let dragged = false,
    panButton = false
  let flight: Flight | null = null
  let current = read({ eye: [0, 0, 7], target: [0, 0, 0], fov: 38 })
  const offset = new Vector3(),
    right = new Vector3(),
    vertical = new Vector3(),
    move = new Vector3()

  function pose(): Pose {
    return {
      eye: offset.setFromSpherical(current.orbit).add(current.center).toArray(),
      target: current.center.toArray(),
      fov: current.fov,
    }
  }

  function set(value: Pose) {
    flight = null
    current = read(value)
    hooks.changed()
  }

  function fly(value: Pose, duration = 0.84) {
    if (duration <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      return set(value)
    const from = read(pose()),
      to = read(value)
    // Cross the ±π seam along the shorter arc. Log radius preserves a
    // continuous zoom rate from the planet all the way to a hull plate.
    const angle = to.orbit.theta - from.orbit.theta
    to.orbit.theta = from.orbit.theta + Math.atan2(Math.sin(angle), Math.cos(angle))
    const distance = from.center.distanceTo(to.center)
    const rise = Math.max(0, distance * 0.35 - Math.max(from.orbit.radius, to.orbit.radius) * 0.5)
    flight = { from, to, elapsed: 0, duration, rise }
    hooks.changed()
  }

  function shift(delta: Vector3) {
    if (!delta.lengthSq()) return
    current.center.add(delta)
    if (flight) {
      flight.from.center.add(delta)
      flight.to.center.add(delta)
    }
    hooks.changed()
  }

  function take(detach = false) {
    hooks.take(detach)
    flight = null
  }

  function zoom(factor: number) {
    if (!Number.isFinite(factor) || factor <= 0 || factor === 1 || !hooks.enabled()) return
    take()
    current.orbit.radius = radius(current.orbit.radius * factor)
    hooks.changed()
  }

  function basis() {
    offset.setFromSpherical(current.orbit).normalize()
    right.crossVectors(up, offset).normalize()
    vertical.crossVectors(offset, right)
  }

  function pan(dx: number, dy: number) {
    take(true)
    basis()
    const scale =
      (2 * current.orbit.radius * Math.tan(MathUtils.degToRad(current.fov / 2))) /
      Math.max(canvas.clientHeight, 1)
    current.center.addScaledVector(right, -dx * scale).addScaledVector(vertical, dy * scale)
    hooks.changed()
  }

  function rotate(dx: number, dy: number) {
    take()
    const rate = 3.5 / Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight))
    current.orbit.theta -= dx * rate
    current.orbit.phi -= dy * rate
    current.orbit.makeSafe()
    hooks.changed()
  }

  // A pinch arrives as two independent pointer streams. Integrate them
  // together each frame so equal and opposite finger movement won't pan.
  function pinch(begin = false) {
    if (touches.size !== 2) return
    const [a, b] = touches.values()
    const span = Math.max(1, a.distanceTo(b))
    const x = (a.x + b.x) * 0.5,
      y = (a.y + b.y) * 0.5
    if (!begin && hooks.enabled()) {
      zoom(lastSpan / span)
      const dx = x - lastCenter.x,
        dy = y - lastCenter.y
      if (Math.hypot(dx, dy) < 1.25) {
        lastSpan = span
        return
      }
      pan(dx, dy)
    }
    lastCenter.set(x, y)
    lastSpan = span
  }

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!hooks.enabled() || e.button > 2 || touches.size >= 2) return
      touches.set(e.pointerId, new Vector2(e.clientX, e.clientY))
      canvas.setPointerCapture(e.pointerId)
      start.set(e.clientX, e.clientY)
      panButton = e.button !== 0 || e.shiftKey
      dragged = touches.size > 1
      if (dragged) pinch(true)
    },
    { signal }
  )

  canvas.addEventListener(
    'pointermove',
    (e) => {
      const last = touches.get(e.pointerId)
      if (!last || !hooks.enabled()) return
      if (touches.size > 1) {
        last.set(e.clientX, e.clientY)
        return
      }
      if (!dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 3) return
      dragged = true
      const dx = e.clientX - last.x,
        dy = e.clientY - last.y
      last.set(e.clientX, e.clientY)
      if (dx || dy) (panButton || e.shiftKey ? pan : rotate)(dx, dy)
    },
    { signal }
  )

  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (!touches.has(e.pointerId)) return
      pinch()
      touches.delete(e.pointerId)
      if (
        !hooks.enabled() ||
        panButton ||
        dragged ||
        Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5
      ) {
        lastBlankTime = -Infinity
        return
      }
      const box = canvas.getBoundingClientRect()
      const ndc = new Vector2(
        (2 * (e.clientX - box.left)) / box.width - 1,
        1 - (2 * (e.clientY - box.top)) / box.height
      )
      if (hooks.pick(ndc)) {
        lastBlankTime = -Infinity
        return
      }
      if (e.timeStamp - lastBlankTime < 380 && start.distanceTo(previousBlank) < 24) {
        lastBlankTime = -Infinity
        hooks.reset()
      } else {
        previousBlank.copy(start)
        lastBlankTime = e.timeStamp
      }
    },
    { signal }
  )
  const release = (e: PointerEvent) => touches.delete(e.pointerId)
  canvas.addEventListener('lostpointercapture', release, { signal })
  canvas.addEventListener('pointercancel', release, { signal })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), { signal })

  const surface = canvas.parentElement ?? canvas
  surface.addEventListener(
    'wheel',
    (e) => {
      if (!hooks.enabled()) return
      e.preventDefault()
      if (gestureScale || touches.size > 1) return
      const units = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1
      const rate = e.ctrlKey ? 0.014 : 0.0022
      zoom(Math.exp(MathUtils.clamp(e.deltaY * rate * units, -1.6, 1.6)))
    },
    options
  )
  // WebKit sends gesture events instead of Ctrl+wheel on some Mac trackpads.
  function gesture(event: Event) {
    if (!hooks.enabled()) return
    event.preventDefault()
    if (event.type === 'gestureend') {
      gestureScale = 0
      return
    }
    const scale = (event as Event & { scale: number }).scale
    if (touches.size > 1 || !(scale > 0)) return
    if (event.type === 'gesturechange' && gestureScale) zoom(gestureScale / scale)
    gestureScale = scale
  }
  for (const event of ['gesturestart', 'gesturechange', 'gestureend'])
    canvas.addEventListener(event, gesture, options)

  const moves = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyQ']
  window.addEventListener(
    'keydown',
    (e) => {
      if (!hooks.enabled() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
      if (
        e.target instanceof Element &&
        e.target.closest('input:not([type="range"]),textarea,select,[contenteditable="true"],dialog')
      )
        return
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        keys.add(e.code)
        return
      }
      if (['+', '=', '-', '_'].includes(e.key)) {
        e.preventDefault()
        zoom(e.key === '-' || e.key === '_' ? 1.25 : 0.8)
      } else if (moves.includes(e.code)) {
        e.preventDefault()
        if (!keys.has(e.code)) take(true)
        keys.add(e.code)
      }
    },
    { signal }
  )
  window.addEventListener('keyup', (e) => keys.delete(e.code), { signal })

  function clear() {
    keys.clear()
    gestureScale = 0
    for (const id of touches.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    touches.clear()
    lastBlankTime = -Infinity
  }
  window.addEventListener('blur', clear, { signal })
  document.addEventListener('visibilitychange', clear, { signal })
  function update(delta: number) {
    if (!hooks.enabled()) {
      if (keys.size || touches.size || gestureScale) clear()
      return false
    }
    const before = lastSpan
    pinch()
    if (flight) {
      const { from, to, duration } = flight
      flight.elapsed += Math.max(0, delta)
      const t = MathUtils.smootherstep(flight.elapsed, 0, duration)
      current.center.lerpVectors(from.center, to.center, t)
      current.orbit.set(
        from.orbit.radius * (to.orbit.radius / from.orbit.radius) ** t +
          flight.rise * Math.sin(Math.PI * t) ** 2,
        MathUtils.lerp(from.orbit.phi, to.orbit.phi, t),
        MathUtils.lerp(from.orbit.theta, to.orbit.theta, t)
      )
      current.fov = MathUtils.lerp(from.fov, to.fov, t)
      if (t >= 1) flight = null
      return true
    }
    if (moves.some((code) => keys.has(code))) {
      basis()
      const axis = (positive: string, negative: string) =>
        Number(keys.has(positive)) - Number(keys.has(negative))
      move
        .copy(right)
        .multiplyScalar(axis('KeyD', 'KeyA'))
        .addScaledVector(offset, axis('KeyS', 'KeyW'))
        .addScaledVector(up, axis('KeyE', 'KeyQ'))
      const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.2 : 0.64
      current.center.addScaledVector(
        move.normalize(),
        Math.max(0.06, current.orbit.radius) * speed * Math.min(0.1, delta)
      )
      return true
    }
    return touches.size === 2 && before !== lastSpan
  }

  return {
    set,
    pose,
    fly,
    update,
    zoom,
    shift,
    dispose() {
      clear()
      controller.abort()
      flight = null
    },
  }
}
