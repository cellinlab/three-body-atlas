import * as T from 'three'
import { exhibit } from '../exhibit.ts'
import { smooth } from '../../core/time.ts'
import { center, director, focus, subject, v, moonRadius, europa, spin } from './camera.ts'
import { lamps } from './lights'
import { districts } from './districts'
import { habitats } from './habitats'
import { space } from './space'
const names: Record<string, string> = {
  street: '街道',
  axis: '轴心',
  asia: '亚洲一号',
  europa: '木卫二',
  cluster: '城群',
}
const label = (id: string) =>
  (id.startsWith('tower:') ? '楼宇' : names[id]) ??
  (id === 'station:1'
    ? '北美一号'
    : id.startsWith('station:')
    ? '太空城 ' + (1 + Number(id.split(':')[1]))
    : '自由飞行')
export async function createExhibit() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.0001, 27000)
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [galaxy, clouds, ice, hull] = await Promise.all(
    ['milky-way.webp', 'jupiter.webp', 'bunker/europa.jpg', 'hull.webp'].map((p) => loader.loadAsync(p))
  )
  const sky = space(scene, galaxy, clouds, ice)
  const asia = new T.Group(),
    room = new T.Group()
  scene.add(asia)
  asia.add(room)
  const sun = lamps(room)
  const district = districts(room)
  const stations = habitats(scene, hull, asia)
  const key = new T.DirectionalLight(0xffd5a2, 2.25)
  key.position.set(1, 1.7, 1)
  const ambient = new T.HemisphereLight(0xe6eaff, 0x73638a, 0.89)
  const rim = new T.DirectionalLight(0x78b4ff, 2.94)
  rim.position.set(-1, 0.85, -1)
  scene.add(key, ambient, rim)
  const ray = new T.Raycaster()
  const locate = (id: string, t: number) => {
    if (!id.startsWith('tower:')) return center(id, t)
    const i = Number(id.slice(6))
    if (!Number.isInteger(i) || i < 0 || i >= district.buildings.count) return null
    const m = new T.Matrix4()
    district.buildings.getMatrixAt(i, m)
    return v(0, 0.5, 0).applyMatrix4(m).applyAxisAngle(v(0, 0, 1), spin(t))
  }
  return exhibit({
    id: 'bunker',
    scene,
    camera,
    director,
    explore: {
      points: Object.entries(names).map(([id, name]) => ({ id, name })),
      label,
      subject,
      position: locate,
      focus(id, t, aspect) {
        const q = locate(id, t)
        if (!id.startsWith('tower:') || !q) return focus(id, t, aspect)
        const eye = q.clone().add(v(-q.x * 0.113, -q.y * 0.113, 0.115))
        return { eye: eye.toArray(), target: q.toArray(), fov: aspect < 0.8 ? 56 : 36 }
      },
      tips: '点选太空城　·　街道与轴心可进城　·　滚轮缩放　·　WASD 飞行',
      entry: { id: 'axis', name: '进入亚洲一号' },
      help: '点「街道」走进亚洲一号，再点楼顶跟随自转，选「黄昏」看向头顶。点「轴心」从失重区看整片灯海，或直接拉远穿出城壳。选择「城群」后点任意一座太空城，就能单独靠近。<br><br>取材自刘慈欣《三体Ⅲ·死神永生》。亚洲一号直径八千米、长四十五千米。地面按约一倍地球重力确定自转速度。两颗天体和城市间距、掠过时间采用压缩尺度。木卫二图像来源 USGS, JPL, &amp; Caltech。',
      recall(id, t) {
        if (id === 'axis' && t < 23) return 30
        if (id === 'street' && t > 17) return 4
        if (id === 'europa' && (t < 46 || t > 53)) return 49.7
        return t
      },
      readout(id, t) {
        if (!locate(id, t)) return null
        const interior = id.startsWith('tower:') || id === 'street' || id === 'axis'
        const cues: [number, string][] = interior
          ? [
              [4, '日间'],
              [20, '黄昏'],
              [32, '夜晚'],
            ]
          : id === 'europa'
          ? [
              [46, '接近'],
              [49.7, '掠过'],
              [53, '远去'],
            ]
          : [
              [37, '外壁'],
              [50, '近遇'],
              [66, '平静'],
            ]
        const detail = interior
          ? '自转中'
          : id === 'asia'
          ? '45 km'
          : id === 'europa'
          ? '冰壳'
          : id === 'cluster'
          ? '26 座'
          : id === 'station:1'
          ? '球形'
          : '椭球形'
        return {
          title: label(id),
          detail,
          choices: cues.map(([time, name]) => ({ time, name, active: Math.abs(time - t) < 0.3 })),
        }
      },
      pick(p) {
        ray.setFromCamera(p, camera)
        if (room.visible) {
          const target = new T.Vector3()
          for (const z of [-10, 0, 10])
            if (ray.ray.intersectSphere(new T.Sphere(v(0, 0, z), 0.34), target)) return 'axis'
          const hit = ray.intersectObject(district.buildings, false)[0]
          return hit?.instanceId !== undefined ? 'tower:' + hit.instanceId : 'street'
        }
        const obj = ray.intersectObjects([stations.body, sky.moon, ...stations.orbs], false)[0]?.object
        return obj?.name || obj?.parent?.name || null
      },
      closest(p, t) {
        const moon = europa(t),
          dx = v(...p.eye).sub(moon)
        if (dx.length() >= moonRadius + 1) return p
        if (!dx.lengthSq()) dx.z = 1
        return {
          ...p,
          eye: dx
            .setLength(moonRadius + 1)
            .add(moon)
            .toArray(),
        }
      },
    },
    update(t, cam) {
      const eye = cam.position
      const inside = Math.hypot(eye.x, eye.y) < 4.03 && Math.abs(eye.z) < 22.57
      const near = inside ? 0.001 : 0.018
      if (cam.near !== near) {
        cam.near = near
        cam.updateProjectionMatrix()
      }
      room.visible = inside
      stations.section.visible = !inside
      ambient.intensity = inside ? 0.68 : 0.86
      key.intensity = inside ? 1.46 : 2.73
      stations.update(t)
      sky.update(t)
      if (inside) {
        sun(t)
        district.update(t, eye)
      }
      return (
        0.33 +
        0.31 * smooth(8, 25, t) -
        0.3 * smooth(30, 37, t) +
        0.62 * smooth(43, 50, t) -
        0.66 * smooth(50, 59, t)
      )
    },
    dispose() {
      galaxy.dispose()
      clouds.dispose()
      ice.dispose()
    },
  })
}
