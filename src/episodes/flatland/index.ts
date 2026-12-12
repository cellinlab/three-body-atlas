import * as T from 'three'
import type { Exhibit, Inspection } from '../../core/types'
import { smooth } from '../../core/time.ts'
import { exhibit } from '../exhibit.ts'
import { starlight, V } from './space.ts'
import { bodies, director, find, focus, height, position, spread, state, subject } from './layout.ts'
import { body } from './shells.ts'
import { frost, paint, plumes } from './paint.ts'

const label = (id: string) => find(id)?.name ?? (id === 'all' ? '全景' : '自由飞行')
const readout: NonNullable<Inspection['readout']> = (id, t) => {
  const b = find(id)
  if (!b && id !== 'all') return null
  const stages = b ? ['接触前', '跌落', '展开'] : ['开端', '日落', '全景']
  return {
    title: label(id),
    detail: b ? '展开 ' + Math.round(100 * state(b, t)) + '%' : '二维太阳系',
    choices: (b
      ? [b.start - 1.5, (b.start + b.end) * 0.5, b.id === 'earth' ? 35 : b.end + 1.25]
      : [2, 44, 66]
    ).map((time, i) => ({ name: stages[i], time, active: Math.abs(t - time) < 0.15 })),
  }
}
export async function createExhibit(): Promise<Exhibit> {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.005, 45000)
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [stars, earth, solar, jupiter] = await Promise.all(
    ['milky-way.webp', 'flatland/land_ocean_ice_cloud_2048.jpg', 'sdo/0171.jpg', 'jupiter.webp'].map(
      (url) => loader.loadAsync(url)
    )
  )
  starlight(scene, stars, 545, 0.41)
  const layers = bodies.map((b) =>
    body(scene, b, b.kind === 0 ? solar : b.kind === 3 ? earth : jupiter)
  )
  const updatePaint = paint(scene),
    updateFrost = frost(scene),
    updatePlumes = plumes(scene)
  const caster = new T.Raycaster(),
    plane = new T.Plane(V(0, 1, 0), 0)
  let time = 0
  return exhibit({
    id: 'flatland',
    scene,
    camera,
    director,
    explore: {
      points: ['neptune', 'earth', 'sun', 'jupiter', 'all'].map((id) => ({ id, name: label(id) })),
      entry: { id: 'earth', name: '看地球展开' },
      tips: '点星球跟随　·　选「跌落」看切面　·　滚轮缩放　·　WASD 飞行',
      help: '先选地球，再依次点「接触前」「跌落」「展开」。拖到侧面看海洋和地核摊进同一张平面。点「全景」可以再选土星、月球或其他行星。按 C 回到电影。<br><br>取材自《死神永生》中的二维太阳系。距离、尺寸和时序经过压缩。剖层和冰晶是小说设想的视觉演绎。<br>Earth imagery by NASA Earth Observatory. Solar imagery courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.',
      subject,
      focus,
      label,
      position,
      readout,
      recall(id, t) {
        return id === 'all' ? 66 : id === 'earth' && t < 20 ? 26 : t
      },
      closest(pose, t) {
        const eye = V(...pose.eye)
        for (const b of bodies) {
          if (t >= b.end) continue
          const c = V(b.x, height(b, t), b.z),
            d = eye.clone().sub(c)
          if (eye.y >= 0 && d.length() < b.radius * 1.004)
            eye.copy(c).add((d.lengthSq() ? d : V(0, 0, 1)).setLength(b.radius * 1.004))
        }
        return { ...pose, eye: eye.toArray() }
      },
      pick(p) {
        caster.setFromCamera(p, camera)
        const ray = caster.ray
        let dist = Infinity,
          id: string | null = null
        const check = (hit: T.Vector3, b: string) => {
          const d = hit.distanceTo(ray.origin)
          if (d < dist) {
            id = b
            dist = d
          }
        }
        const floor = ray.intersectPlane(plane, V())
        const saturnRing = scene.getObjectByName('saturn-ring')
        if (saturnRing) {
          const h = caster.intersectObject(saturnRing, false)[0]
          if (h && h.point.y > 0) check(h.point, 'saturn')
        }
        for (const b of bodies) {
          if (time < b.end) {
            const hit = ray.intersectSphere(new T.Sphere(V(b.x, height(b, time), b.z), b.radius), V())
            if (hit && hit.y >= 0) check(hit, b.id)
          }
          if (
            floor &&
            Math.hypot(floor.x - b.x, floor.z - b.z) <=
              spread(b, time) * (b.id === 'saturn' ? 1.94 : b.id === 'earth' ? 1.45 : 1)
          )
            check(floor, b.id)
        }
        return id
      },
    },
    update(t) {
      camera.near = Math.min(0.55, 0.012 + 0.006 * Math.abs(camera.position.y))
      camera.updateProjectionMatrix()
      time = t
      const sunHeight = Math.max(0, height(find('sun')!, t))
      for (const layer of layers) layer.update(t, sunHeight)
      updatePaint(t)
      updateFrost(t)
      updatePlumes(t)
      return 0.38 + 0.57 * smooth(36, 46, t) - 0.76 * smooth(63, 72, t)
    },
    dispose() {
      for (const asset of [stars, earth, solar, jupiter]) asset.dispose()
    },
  })
}
