import * as T from 'three'
import { smooth, randomSource } from '../../core/time.ts'
import { exhibit } from '../exhibit.ts'
import { lens, v, visit } from '../universe-647/craft.ts'
import { core, orbit } from './star.ts'
import { shuttle, shuttlePosition } from './shuttle.ts'
import { adrift, forest, gateAt } from './forest.ts'
import { archive, inscription, rockAt } from './archive.ts'

export function director(t: number, a: number) {
  const shot = (eye: T.Vector3, p: T.Vector3, fov: number, fit = 0.96) => lens(a, eye, p, fov, fit)
  const track = (p: T.Vector3, offset: T.Vector3, fov: number, fit = 0.92) =>
    shot(p.clone().add(offset), p, fov, fit)
  if (t < 9) {
    const u = t / 9
    const angle = 0.33 - 0.53 * u
    const r = 352 - 112 * u
    return track(
      core().add(v(0, 26 * u, 0)),
      v(r * Math.sin(angle), 119 + u * 5, r * Math.cos(angle)),
      49
    )
  }
  if (t < 17) {
    const u = (t - 9) / 8
    const r = 13.7 - 4.9 * Math.sin(u * Math.PI)
    const angle = 1.17 - 2.4 * u
    return track(
      shuttlePosition(t),
      v(Math.sin(angle) * r, 4.6 - 3.6 * u, Math.cos(angle) * r),
      41,
      1.52
    )
  }
  if (t < 29) {
    const u = smooth(16, 29, t)
    const angle = -0.84 + u * 1.44
    const r = 22 + 41 * Math.sin(u * Math.PI)
    return track(
      shuttlePosition(t),
      v(r * Math.sin(angle), -1.75 + 3.69 * u, r * Math.cos(angle)),
      53 + u * 12
    )
  }
  if (t < 38) {
    const u = smooth(28.5, 38.7, t)
    const p = shuttlePosition(t)
    return track(p, v(7 + 6 * u, 1.4 - 0.64 * u, 13.6 - 7 * u), 53)
  }
  if (t < 46) {
    const u = (t - 38) / 8
    return track(adrift(t), v(-1.61 + 2.42 * u, -0.24 + 0.52 * u, 1.61 - 0.62 * u), 47)
  }
  if (t < 57) {
    const u = smooth(45, 52.3, t),
      q = smooth(52, 57.8, t)
    return shot(
      inscription(-6 + 6.34 * u, 3.5 - 3.2 * u + q * 1.12, 10.4 + u * 1.1 - q * 2.2),
      inscription(-0.28 + 0.28 * u, 1.19 - 0.99 * u + q * 1.24, 0),
      51 - 5 * u - 3 * q,
      1.48
    )
  }
  if (t < 65) {
    const u = (t - 57) / 8
    return shot(
      v(4.85 - 4.11 * u, 0.54 + 1.23 * u, 9 - 3 * u),
      v(0, 0.12 + 1.63 * smooth(58, 62, t), 0),
      44
    )
  }
  const u = smooth(64, 72.8, t)
  return shot(v(0.67 * (1 - u), 1.8 + 0.17 * (1 - u), 5.83 - 5.32 * u), v(0, 1.8, 0), 47, 0.83)
}

export async function createExhibit() {
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [stars, plates] = await Promise.all(
    ['milky-way.webp', 'hull.webp'].map((f) => loader.loadAsync(f))
  )
  const random = randomSource(508)
  const relief = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => Math.floor(random() * 256)),
    256,
    256,
    T.RedFormat
  )
  relief.magFilter = T.LinearFilter
  relief.minFilter = T.LinearMipMapLinearFilter
  relief.generateMipmaps = true
  relief.needsUpdate = true
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.025, 6000)
  const world = orbit(scene, stars, relief),
    ship = shuttle(scene, plates),
    plants = forest(scene),
    tablet = archive(scene)
  const ambient = new T.HemisphereLight(0xa6beff, 0x676bb4, 1.72)
  scene.add(ambient)
  const { watch, explore } = visit(
    camera,
    {
      globe: {
        name: '蓝星',
        where: core,
        eye: v(-142, 119, 292),
        angle: 50,
        time: 5,
        span: [0, 29],
        detail: '植被变迁',
      },
      shuttle: {
        name: '穿梭机',
        where: shuttlePosition,
        eye: v(-6, 3.22, 10),
        angle: 43,
        time: 13,
        span: [9, 38],
        detail: '低空与轨道',
      },
      life: {
        name: '气球',
        where: adrift,
        eye: v(0.09, 0.18, 1.05),
        angle: 46,
        time: 42,
        span: [38, 46],
        detail: '林间浮游',
      },
      stone: {
        name: '石刻',
        where: rockAt,
        eye: v(0.3, 7.47, 8.96),
        angle: 52,
        time: 54,
        span: [46, 57],
        detail: '地下约 26 米',
      },
      gate: {
        name: '门',
        where: gateAt,
        eye: v(0.7, 0.16, 5.8),
        angle: 46,
        time: 64,
        span: [61, 72],
        detail: '时间之外',
      },
    },
    { id: 'stone', name: '读岩层里的信' },
    (t) => (t < 9 ? 'globe' : t < 38 ? 'shuttle' : t < 46 ? 'life' : t < 57 ? 'stone' : 'gate'),
    '点「蓝星」比较前后两次看到的陆地颜色。点「气球」近看林间的发光生物。「石刻」可看岩层遥感的复原画面。<br><br>取材自刘慈欣《三体Ⅲ·死神永生》。石刻只转写第一行，其余以残痕表示。轨道、地表和地下剖面使用分段比例。银线、植被变化和地质扫描是视觉演绎。'
  )
  explore.space = (t) => (t < 29 ? 'orbit' : t < 46 ? 'forest' : t < 57 ? 'stone' : 'return')
  watch(world.world, 'globe')
  watch(ship.g, 'shuttle')
  watch(plants.life, 'life')
  watch(plants.door, 'gate')
  watch(tablet.surface, 'stone')
  watch(tablet.layer, 'stone')
  explore.closest = (pose, t) => {
    const p = v(...pose.eye)
    if (t < 29) {
      if (p.distanceTo(core()) >= 120.3) return pose
      const from = p.sub(core())
      if (from.lengthSq() < 0.000001) from.z = 1
      return { ...pose, eye: from.normalize().multiplyScalar(120.3).add(core()).toArray() }
    }
    if (t >= 46 && t < 57) return pose
    return p.y < 0.076 ? { ...pose, eye: [p.x, 0.076, p.z] } : pose
  }
  return exhibit({
    id: 'blue',
    scene,
    camera,
    director,
    explore,
    update(t) {
      world.update(t)
      ship.update(t)
      plants.update(t)
      tablet.update(t)
      ambient.intensity = t < 29 ? 1.62 : 1.46 - 0.88 * smooth(36, 56, t)
      return t < 17 ? 0.39 : t < 29 ? 0.82 : t < 46 ? 0.41 : t < 57 ? 0.28 : 0.53
    },
    dispose() {
      tablet.dispose()
      stars.dispose()
      relief.dispose()
    },
  })
}
