import * as T from 'three'
import { exhibit } from '../exhibit.ts'
import { center, director, focus, subject, v } from './camera'
import { skiff, reply } from './probe'
import { relic } from './ring'
import { stars, falling } from './remnant'
import { facets } from './polytope'
import { smooth } from '../../core/time'
const names: Record<string, string> = {
  skiff: '太空艇',
  facet: '翘曲点',
  ring: '魔戒',
  rim: '环壁',
  receiver: '点阵',
}
export async function createExhibit() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.002, 63000)
  const galaxy = await new T.TextureLoader().loadAsync(
    import.meta.env.BASE_URL + 'textures/milky-way.webp'
  )
  const sky = stars(scene, galaxy)
  const plating = await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'textures/hull.webp')
  plating.wrapS = plating.wrapT = T.RepeatWrapping
  plating.anisotropy = 4
  plating.repeat.set(2, 1)
  const boat = skiff(scene, plating)
  const ring = relic(scene)
  const gate = facets(scene)
  const dust = falling(scene)
  const key = new T.DirectionalLight(0xffe5c2, 3.8)
  key.position.set(3, 4, 2)
  const edge = new T.DirectionalLight(0x7ebafa, 4.2)
  edge.position.set(-1, 1, -2)
  scene.add(key, edge, new T.HemisphereLight(0xb4d5ff, 0x8365a0, 0.96))
  const ray = new T.Raycaster()
  return exhibit({
    id: 'fourth-dimension',
    scene,
    camera,
    director,
    explore: {
      points: Object.entries(names).map(([id, name]) => ({ id, name })),
      focus,
      position: center,
      subject,
      entry: { name: '近看魔戒', id: 'ring' },
      tips: '点选环壁或太空艇　·　滚轮缩放　·　WASD 飞行',
      help: '切到「翘曲点」，拖动时间轴或转动视角，观察四维正二十四胞体的三维投影。点「点阵」可以回看通信过程。选择「魔戒」，从环孔穿过去或从侧面看它跌入三维。<br><br>取材自刘慈欣《三体Ⅲ·死神永生》。四维投影用来表现内外可见，空间尺度、坠落和跃迁按情节设计。点阵装置是对艇内接收界面的想象。',
      label: (id) => names[id] ?? '自由飞行',
      readout(id, t) {
        if (!names[id]) return null
        const cues: [number, string][] =
          id === 'receiver'
            ? [
                [33, '64 点'],
                [37.5, '57 点'],
                [38.5, '数字'],
              ]
            : id === 'facet'
            ? [
                [8, '起始'],
                [11, '旋转'],
                [15.5, '穿入'],
              ]
            : id === 'skiff'
            ? [
                [1, '接近'],
                [10, '进入'],
                [27, '穿环'],
              ]
            : id === 'rim'
            ? [
                [30, '环箍'],
                [48, '电路'],
                [55, '边界'],
              ]
            : [
                [31, '完整'],
                [62.9, '坠落'],
                [67, '尘埃'],
              ]
        return {
          title: names[id],
          detail:
            id === 'receiver'
              ? t < 33
                ? '等待'
                : String(reply(t))
              : id === 'facet'
              ? '24 顶点'
              : id === 'skiff'
              ? '考察艇'
              : t >= 64.15
              ? '残迹'
              : '墓地',
          choices: cues.map(([time, name]) => ({ time, name, active: Math.abs(time - t) < 0.16 })),
        }
      },
      recall(id, t) {
        if (id === 'facet' && (t < 7 || t > 52)) return 10
        if (id === 'receiver' && (t < 33 || t >= 43)) return 33
        if ((id === 'ring' || id === 'rim') && (t < 25.25 || t > 61)) return 53
        return t
      },
      pick(p) {
        ray.setFromCamera(p, camera)
        const hits = ray.intersectObjects([boat.root, ring.hull, gate.root], true)
        for (const h of hits) {
          let o: T.Object3D | null = h.object
          let name = ''
          while (o) {
            if (o.name && !name) name = o.name
            if (!o.visible) break
            o = o.parent
          }
          if (o) continue
          if (name === 'ring') return 'rim'
          if (name) return name
        }
        return null
      },
      closest(p, t) {
        const eye = v(...p.eye),
          c = center('skiff', t)!
        if (eye.distanceTo(c) < 0.68 && t < 33) {
          const delta = eye.sub(c)
          if (delta.lengthSq() === 0) delta.y = 1
          return { ...p, eye: delta.setLength(0.68).add(c).toArray() }
        }
        return p
      },
    },
    update(t, cam, h) {
      const d = cam.position.distanceTo(center('skiff', t)!)
      const near = Math.max(0.0002, Math.min(0.12, cam.position.length() * 0.00035, d * 0.002))
      if (near !== cam.near) {
        cam.near = near
        cam.updateProjectionMatrix()
      }
      sky(t)
      boat.update(t)
      ring.update(t)
      gate.update(t)
      dust(t, h)
      return (
        0.31 +
        0.49 * smooth(8, 24, t) -
        0.47 * smooth(25, 33, t) +
        0.67 * smooth(52, 63.5, t) -
        0.9 * smooth(64, 70, t)
      )
    },
    dispose() {
      galaxy.dispose()
    },
  })
}
