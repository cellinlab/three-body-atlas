import * as T from 'three'
import { exhibit } from '../exhibit.ts'
import { starlight, V } from '../flatland/space.ts'
import type { Exhibit, Inspection } from '../../core/types'
import { smooth } from '../../core/time.ts'
import {
  director,
  focus,
  labels,
  opening,
  position,
  subject,
  planetRadius,
  eyeRadius,
  irisOrigin,
} from './layout.ts'
import { accelerator, filaments, processShip } from './machinery.ts'
import { membrane } from './membrane.ts'
import { optics } from './optics.ts'

const label = (id: string) => labels[id] ?? '自由飞行'
const readout: NonNullable<Inspection['readout']> = (id, t) => {
  if (!labels[id]) return null
  const detail =
    t < 8
      ? '轨道加速'
      : t < 15
      ? '一维'
      : t < 30
      ? '三维'
      : t < 41
      ? '展开 ' + Math.round(100 * opening(t)) + '%'
      : t < 60
      ? '蚀刻'
      : t < 67
      ? '升维'
      : '六维'
  const shots = t < 30 ? ['strand', 'eye', 'shell'] : ['shell', 'worker', 'orbs']
  return {
    title: labels[id],
    detail,
    choices: shots.map((key, i) => ({
      name: t < 30 ? ['丝线', '巨眼', '二维'][i] : ['全景', '近看', '镜球'][i],
      target: key,
      time: t < 30 ? [11.7, 22, 36.1][i] : [54, 45, 69][i],
      active: id === key,
    })),
  }
}
function recall(id: string, t: number) {
  if (id === 'strand' && (t < 9 || t > 13.7)) return 11.7
  if (id === 'eye' && (t < 16 || t >= 29.5)) return 22
  if (id === 'shell' && (t <= 30 || t >= 65.5)) return 54
  if (id === 'worker' && (t < 41 || t > 55)) return 45
  if (id.startsWith('orb') && t < 67) return 69
  return t
}
export async function createExhibit(): Promise<Exhibit> {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.01, 38000)
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [sky, sand, alloy] = await Promise.all(
    ['milky-way.webp', 'loess.webp', 'hull.webp'].map((p) => loader.loadAsync(p))
  )
  sand.wrapT = sand.wrapS = T.RepeatWrapping
  starlight(scene, sky, 885, 0.54)
  const layers = [
    optics(scene, sky, sand),
    accelerator(scene),
    filaments(scene),
    membrane(scene, sky),
    processShip(scene, alloy),
  ]
  const caster = new T.Raycaster()
  let now = 0
  return exhibit({
    id: 'sophon',
    scene,
    camera,
    director,
    explore: {
      points: ['ring', 'eye', 'shell', 'worker', 'orbs'].map((id) => ({ id, name: labels[id] })),
      entry: { id: 'worker', name: '近看电路蚀刻' },
      label,
      subject,
      readout,
      focus,
      position,
      recall,
      help: '点「巨眼」后按空格，虹膜会慢慢褪去。选「薄膜」和「蚀刻船」，在行星全貌和近处的电路之间切换。最后可以逐颗点选镜球，看表面映出的行星。<br>拖动旋转，滚轮或双指缩放，WASD 飞行，按 C 回到电影。<br><br>取材自刘慈欣《三体》第 33 章。用曲面、轨道与细线表现几次不同的展开结果。时间和空间经过压缩，维度变化是想象中的投影。',
      tips: '点镜球近看反射　·　选蚀刻船跟随　·　滚轮缩放　·　WASD 飞行',
      closest(pose, t) {
        const eye = V(...pose.eye)
        function stayOut(center: T.Vector3, r: number) {
          const dist = eye.clone().sub(center)
          if (dist.length() < r + 0.012)
            eye.copy(center).add((dist.lengthSq() ? dist : V(0, 0, 1)).setLength(r + 0.012))
        }
        stayOut(V(), planetRadius)
        if (eyeRadius(t) > 0) stayOut(irisOrigin, eyeRadius(t))
        if (t >= 67) for (let i = 0; i < 4; i++) stayOut(position('orb' + i, t)!, 0.79)
        return { ...pose, eye: eye.toArray() }
      },
      pick(p) {
        caster.setFromCamera(p, camera)
        const pickable: T.Object3D[] = []
        scene.traverseVisible((o) => {
          if (o instanceof T.Mesh && labels[o.name]) pickable.push(o)
        })
        for (const hit of caster.intersectObjects(pickable, false)) {
          if (hit.object.name === 'shell') {
            const q = hit.point.sub(hit.object.position).normalize()
            if (-q.x < Math.cos(Math.PI * opening(now))) continue
          }
          return hit.object.name
        }
        return null
      },
    },
    update(t) {
      now = t
      for (const update of layers) update(t)
      return 0.38 + 0.57 * smooth(30, 54, t) - 0.65 * smooth(61, 72, t)
    },
    dispose() {
      sky.dispose()
      sand.dispose()
      alloy.dispose()
    },
  })
}
