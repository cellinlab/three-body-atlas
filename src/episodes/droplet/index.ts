import * as T from 'three'
import type { Exhibit } from '../../core/types'
import { clamp, smooth } from '../../core/time'
import { createMirror } from './mirror'
import { createSky, environmentUniforms } from './environment'
import { orchestra } from './music'
import { debris } from './debris'
import { createFleet } from './fleet'

export async function createExhibit(): Promise<Exhibit> {
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [sky, planet, hull] = await Promise.all(
    ['milky-way.webp', 'jupiter.webp', 'hull.webp'].map((src) => loader.loadAsync(src))
  )
  const uniforms = environmentUniforms(sky, planet)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.022, 520)
  const mirror = createMirror(uniforms)
  const fleet = createFleet(hull, mirror.clone())
  const remnants = debris()
  scene.add(createSky(uniforms), mirror, fleet.group, remnants.instances)
  const center = new T.Vector3(),
    offset = new T.Vector3()
  const spherical = new T.Spherical()
  return {
    scene,
    camera,
    compose: orchestra,
    frame(t, aspect, view, pixelHeight) {
      const portrait = 1 - smooth(0.55, 1.46, aspect)
      const wide = t >= 16 && t < 60
      uniforms.seconds.value = t
      uniforms.fleetPresence.value = 1 - smooth(34, 58, t)
      uniforms.portrait.value = portrait
      mirror.visible = !wide
      remnants.update(t)
      fleet.group.visible = wide
      camera.aspect = aspect
      camera.fov = 38
      center.set(0, 0, 0)
      if (!wide) {
        const last = t >= 60
        const push = last ? 1 - smooth(60, 72, t) : smooth(5, 16, t)
        const travel = last ? 72 - t : t
        const scale = Math.min(1, aspect / 1.08)
        mirror.rotation.z = 0.33 + 0.35 * portrait + 0.044 * Math.sin(travel * 0.32)
        mirror.rotation.y = -0.038 * travel
        mirror.position.set((0.37 - 0.21 * portrait) * scale, 0.425 - 0.29 * portrait, 0.0)
        mirror.scale.setScalar(scale)
        center.lerp(mirror.position, 0.75 * push)
        center.x -= 0.86 * push * scale
        const distance = 7.2 - (last ? 2.2 : 4.45) * push
        const yaw = travel * (last ? -0.035 : 0.021)
        offset.set(Math.sin(yaw) * distance, 0.26 * Math.sin(travel * 0.23), Math.cos(yaw) * distance)
      } else if (t < 34) {
        const v = (t - 16) / 18
        const lift = smooth(17, 34, t)
        center.set(0.775 - 5 * lift, -0.09, 41.925 - 39 * lift)
        offset.set(1.25 + 28 * v * v, 0.46 + 20 * lift * lift, 1.32 + 2.1 * v + 56 * lift * lift)
      } else if (t < 48) {
        const u = smooth(34, 48, t)
        const sweep = clamp((t - 34) / 1.79)
        const x = -37.975 + 76 * sweep * (0.84 + 0.16 * sweep)
        center.set(x * (1 - smooth(34.65, 36.82, t)), 0, 41.92 - 21 * u)
        offset.set(
          2 - 29 * u,
          1.85 + 22 * u + 8 * smooth(34, 37.6, t),
          4.4 + 34 * u + 22 * smooth(34, 37.8, t)
        )
      } else {
        const v = (t - 48) / 12
        center.set(0, 0, 3 - 27 * v)
        offset.set(38 - 25 * v, 35 + 23 * v, 69 + 10 * v)
      }
      if (wide) offset.multiplyScalar(1 + 0.64 * portrait)
      spherical.setFromVector3(offset)
      spherical.theta += view.yaw
      spherical.phi = clamp(spherical.phi + view.pitch, 0.045, Math.PI - 0.045)
      spherical.radius = Math.max(wide ? 0.8 : 2.74 * mirror.scale.x, spherical.radius * view.zoom)
      camera.position.setFromSpherical(spherical).add(center)
      camera.lookAt(center)
      camera.updateProjectionMatrix()
      if (wide) fleet.update(t, camera, pixelHeight)
      return 0.18 + 0.22 * smooth(0, 16, t) + 0.6 * smooth(27, 46, t) - 0.92 * smooth(54, 63, t)
    },
    dispose() {
      const materials = new Set<T.Material>()
      scene.traverse((obj) => {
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
