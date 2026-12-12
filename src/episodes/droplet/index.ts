import * as T from 'three'
import type { Exhibit } from '../../core/types'
import { smooth } from '../../core/time'
import { createMirror } from './mirror'
import { createSky, environmentUniforms } from './environment'
import { orchestra } from './music'
import { debris } from './debris'
import { createFleet } from './fleet'
import { createMarkings } from './registry'
import { classes } from './vessel'
import { director, closest, focus, landmark, shipId } from './camera'
import {
  count,
  events,
  probePosition,
  probeRotation,
  probeScale,
  vesselPosition,
  variantOf,
  jupiter,
  radius,
} from './layout'

export async function createExhibit(): Promise<Exhibit> {
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [sky, planet, hull] = await Promise.all(
    ['milky-way.webp', 'jupiter.webp', 'hull.webp'].map((src) => loader.loadAsync(src))
  )
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.001, 6000)
  const size = matchMedia('(max-width: 680px)').matches ? 512 : 1024
  const capture = new T.WebGLCubeRenderTarget(size, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const observer = new T.PerspectiveCamera(90, 1, 0.001, 1800)
  const cube = new T.CubeCamera(0.001, 1800, capture)
  const uniforms = { ...environmentUniforms(sky, planet), ships: { value: capture.texture } }
  const mirror = createMirror(uniforms)
  mirror.scale.setScalar(probeScale)
  const fleet = createFleet(hull)
  const reflectedScene = new T.Scene()
  reflectedScene.add(fleet.group)
  const marks = createMarkings()
  const remnants = debris()
  remnants.instances.scale.setScalar(probeScale)
  probePosition(60, remnants.instances.position)
  // The sky shader integrates the atmospheric limb. A matching depth-only
  // surface hides the ships when the observer crosses to the far side.
  const depth = new T.Mesh(
    new T.SphereGeometry(radius, 192, 128),
    new T.MeshBasicMaterial({ colorWrite: false })
  )
  depth.position.copy(jupiter)
  depth.renderOrder = -90
  scene.add(createSky(uniforms), depth, mirror, reflectedScene, remnants.instances, marks.group)
  const target = new T.Vector3()
  let now = 0,
    captured = -1,
    height = 1
  const invalidate = () => {
    captured = -1
  }
  let canvas: HTMLCanvasElement | undefined
  function reflection(renderer: T.WebGLRenderer) {
    if (!canvas) {
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      canvas = renderer.domElement
      canvas.addEventListener('webglcontextrestored', invalidate)
    }
    // The fleet is stationary until the approach. Changing the viewer or
    // rotating the mirror does not invalidate an omnidirectional capture.
    const at = Math.max(30, now)
    if (at === captured || camera.position.distanceToSquared(mirror.position) > 4) return
    cube.position.copy(mirror.position)
    cube.updateMatrixWorld()
    observer.position.copy(cube.position)
    fleet.update(now, observer, size, -1, true)
    cube.update(renderer, reflectedScene)
    captured = at
  }
  function pick(point: T.Vector2) {
    const caster = new T.Raycaster()
    caster.setFromCamera(point, camera)
    const ray = caster.ray
    const hit = caster.intersectObject(mirror, false)[0]
    if (hit?.normal) {
      ray.origin.copy(mirror.position)
      ray.direction.reflect(hit.normal.transformDirection(mirror.matrixWorld)).normalize()
    }
    const box = new T.Box3(),
      p = new T.Vector3(),
      q = new T.Vector3()
    const extents = [
      new T.Vector3(0.31, 0.16, 1),
      new T.Vector3(0.394, 0.228, 1),
      new T.Vector3(0.416, 0.214, 1),
    ]
    const surface = ray.intersectSphere(new T.Sphere(jupiter, radius), q)
    let limit = surface ? surface.distanceTo(ray.origin) : Infinity
    let index = -1
    const tolerance = hit?.normal ? 0.005 : (Math.tan((camera.fov * Math.PI) / 360) * 10) / height
    for (let i = 0; i < count; i++) {
      if (now >= events[i]) continue
      vesselPosition(i, now, p)
      const dist = p.distanceTo(ray.origin)
      if (dist > limit + 0.6) continue
      box
        .setFromCenterAndSize(p, extents[variantOf(i)])
        .expandByScalar(Math.min(0.28, tolerance * dist))
      if (!ray.intersectBox(box, q)) continue
      const d = ray.origin.distanceTo(q)
      if (d < limit) {
        index = i
        limit = d
      }
    }
    if (
      !hit &&
      ray.distanceToPoint(mirror.position) <
        Math.max(0.017, ray.origin.distanceTo(mirror.position) * tolerance) &&
      ray.origin.distanceTo(mirror.position) < limit
    )
      return 'probe'
    return index >= 0 ? 'ship:' + index : hit ? 'probe' : null
  }
  const p = new T.Vector3()
  return {
    scene,
    camera,
    compose: orchestra,
    explore: {
      points: [
        { id: 'probe', name: '水滴' },
        { id: 'fleet', name: '舰队全景' },
        { id: 'ship:25', name: '单舰近观' },
        { id: 'planet', name: '木星' },
      ],
      count,
      position: landmark,
      detail(point, id) {
        const i = shipId(id)
        if (i < 0 || now >= events[i]) return null
        const ray = new T.Raycaster()
        ray.setFromCamera(point, camera)
        const hit = fleet.surface(ray, i, now)
        if (!hit) return null
        const eye = camera.position
          .clone()
          .sub(hit.point)
          .setLength(Math.min(0.235, hit.distance * 0.55))
          .add(hit.point)
        return { eye: eye.toArray(), target: hit.point.toArray(), fov: camera.fov }
      },
      focus,
      pick,
      subject: (t) => (t < 16 || t >= 60 ? 'probe' : t < 24 ? 'ship:25' : 'fleet'),
      recall: (id, t) =>
        (shipId(id) >= 0 && !landmark(id, t)) || (id === 'fleet' && t >= 58) ? 16 : t,
      label(id) {
        const i = shipId(id)
        if (i >= 0) return classes[variantOf(i)] + '  /  ' + String(i + 1).padStart(4, '0')
        return this.points.find((p) => p.id === id)?.name ?? '自由飞行'
      },
      closest,
      cameraPose: () => ({ eye: camera.position.toArray(), target: target.toArray(), fov: camera.fov }),
    },
    frame(t, aspect, view, pixelHeight, renderer) {
      now = t
      height = renderer.domElement.clientHeight || pixelHeight
      uniforms.seconds.value = t
      uniforms.portrait.value = 1 - smooth(0.55, 1.46, aspect)
      probePosition(t, mirror.position)
      probeRotation(t, mirror.quaternion)
      uniforms.probeCenter.value.copy(mirror.position)
      remnants.update(t)
      const pose = view.pose ?? director(t, aspect)
      target.fromArray(pose.target)
      camera.position.fromArray(pose.eye)
      const distance = camera.position.distanceTo(mirror.position)
      const altitude = camera.position.distanceTo(jupiter) - radius
      uniforms.skyLight.value = 1 - 0.55 * smooth(0.4, 19, distance) * (1 - smooth(130, 520, altitude))
      camera.fov = pose.fov
      camera.aspect = aspect
      camera.near = Math.min(0.1, Math.max(0.000025, camera.position.distanceTo(target) * 0.001))
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      reflection(renderer)
      let selected = shipId(view.focus ?? '')
      if (selected < 0 || t >= events[selected]) {
        let best = 1
        selected = -1
        for (let i = 0; i < count; i++) {
          if (t >= events[i]) continue
          const d = vesselPosition(i, t, p).distanceToSquared(target)
          if (d < best) {
            best = d
            selected = i
          }
        }
      }
      fleet.update(t, camera, pixelHeight, selected)
      marks.group.visible = selected >= 0
      if (selected >= 0) {
        marks.update(selected, variantOf(selected))
        vesselPosition(selected, t, marks.group.position)
      }
      return 0.18 + 0.22 * smooth(0, 16, t) + 0.6 * smooth(27, 46, t) - 0.92 * smooth(54, 63, t)
    },
    dispose() {
      canvas?.removeEventListener('webglcontextrestored', invalidate)
      capture.dispose()
      marks.dispose()
      const materials = new Set<T.Material>()
      scene.traverse((obj) => {
        if (obj instanceof T.DirectionalLight) obj.shadow.dispose()
        if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line) {
          obj.geometry.dispose()
          for (const m of [obj.material].flat()) materials.add(m)
          if (obj instanceof T.InstancedMesh) obj.dispose()
        }
      })
      materials.forEach((m) => m.dispose())
      sky.dispose()
      planet.dispose()
      hull.dispose()
    },
  }
}
