import * as T from 'three'
import { smooth } from '../../core/time'
import type { Exhibit, Inspection } from '../../core/types'
import { air, stars, sunAxis } from './physics'
import { createCrowd } from './crowd'
import { createMonument } from './monument'
import { center, closest, director, focus, labels, points, starID, subject } from './camera'
import { firmament } from './sky'
import { funnel } from './funnel'
import { atmosphere } from './air'
import { plateau } from './plateau'
import { compose } from './music'

const celestial = (id: string) => id === 'suns' || id === 'side' || id === 'stream' || starID(id)
const label = (id: string) => labels[id] ?? (id.startsWith('operator:') ? '旗手' : '自由飞行')
const readout: NonNullable<Inspection['readout']> = (id, t) => {
  const here = center(id, t)
  if (!here) return null
  if (celestial(id)) {
    return {
      title: label(id),
      detail: t <= 54 ? '三星共线' : '三星逐渐错开',
      choices: [
        { name: '正面', time: t, target: 'suns', active: id === 'suns' },
        { name: '侧面', time: t, target: 'side', active: id === 'side' },
        { name: t < 60 ? '错开' : '重合', time: t < 60 ? 69 : 52, target: 'suns', active: false },
      ],
    }
  }
  const cues =
    id === 'trace' ? [5, 25, 45] : id === 'tower' || id === 'relic' ? [6, 25, 34] : [12, 18, 27]
  return {
    title: label(id),
    detail: id === 'trace' ? '六公里见方' : '高度 ' + here.y.toFixed(1) + ' m',
    choices: cues.map((time, i) => ({
      name: ['初始', '离地', '远去'][i],
      time,
      active: Math.abs(t - time) < 0.2,
    })),
  }
}

export async function createExhibit(): Promise<Exhibit> {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.055, 98000)
  const loader = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const assets = await Promise.all(
    ['loess.webp', 'dawn.webp', 'milky-way.webp', ...stars.map((s) => 'sdo/' + s.band + '.jpg')].map(
      (p) => loader.loadAsync(p)
    )
  )
  const sky = firmament(scene, assets[1], assets[2], assets.slice(3))
  const ground = plateau(scene, assets[0])
  const cloud = funnel(scene)
  const crowd = createCrowd(),
    tower = createMonument()
  const fog = (scene.fog = new T.FogExp2(0xc18562, 0.0027))
  const light = new T.DirectionalLight(0xffd19b, 3.1),
    fill = new T.DirectionalLight(0xbad6ff, 0.71)
  const ambient = new T.HemisphereLight(0xd0e6ff, 0xb57d5e, 1.19)
  fill.position.set(-0.7, 0.22, 0.54)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.normalBias = 0.025
  light.shadow.bias = -0.00012
  light.shadow.autoUpdate = false
  scene.add(crowd.group, tower.group, light, light.target, fill, ambient)
  const haze = atmosphere(scene, assets[0])
  const target = new T.Vector3(),
    caster = new T.Raycaster()

  const warm = new T.Color(0xffcd97),
    white = new T.Color(0xfff4e2)
  const orange = new T.Color(0xcc9370),
    dark = new T.Color(0x443f4d)
  return {
    scene,
    camera,
    compose: (ctx) => compose(ctx, camera),
    explore: {
      points,
      entry: { id: 'suns', name: '看三日连珠' },
      label,
      subject,
      focus,
      position: center,
      closest,
      readout,
      help: '点「看三日连珠」，再选「侧面」，看遮在太阳后面的两颗恒星。点任意一颗，可近看它的表面。<br>石台、浑仪和近处旗手都可以点选。点「离地」查看悬浮时刻，再按空格跟随。<br>拖动旋转，滚轮或双指缩放，WASD 飞行，Q / E 升降。按 C 回到电影。<br><br>取材自刘慈欣《三体》第 17 章。恒星表面使用太阳观测图像重新配色。天文尺度和时间经过压缩。离地与解体依小说设定编排，未进行真实的引力与流体求解。<br>Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.',
      tips: '点旗手或浑仪跟随　·　点三日切换视角　·　滚轮缩放　·　WASD 飞行',
      cameraPose: () => ({ eye: camera.position.toArray(), target: target.toArray(), fov: camera.fov }),
      recall(id, t) {
        if ((id === 'suns' || id === 'side') && t < 30) return 52
        if (id === 'trace' && t < 16) return 45
        return t
      },
      pick(p) {
        caster.setFromCamera(p, camera)
        const h = crowd.hit(caster)
        let best = h?.distance ?? Infinity,
          id = h?.id ?? null
        const monument = caster.intersectObject(tower.group, true)[0]
        if (monument && monument.distance < best) {
          best = monument.distance
          id = monument.object.name === '赤道浑仪' ? 'relic' : 'tower'
        }
        for (const [i, { orb }] of sky.globes.entries()) {
          const point = caster.ray.intersectSphere(
            new T.Sphere(orb.position, stars[i].radius),
            new T.Vector3()
          )
          if (point && caster.ray.origin.distanceTo(point) < best) {
            id = 'sun' + i
            best = caster.ray.origin.distanceTo(point)
          }
        }
        if (!id && camera.position.y > 380) {
          const point = caster.ray.intersectPlane(
            new T.Plane(new T.Vector3(0, 1, 0), 0),
            new T.Vector3()
          )
          if (point && Math.max(Math.abs(point.x), Math.abs(point.z)) < 3000) id = 'trace'
        }
        return id
      },
    },
    frame(t, aspect, view, height, renderer) {
      const pose = view.pose ?? director(t, aspect)
      target.fromArray(pose.target)
      const eye = camera.position.fromArray(pose.eye)
      const distance = target.distanceTo(eye)
      camera.aspect = aspect
      camera.near = Math.max(0.04, Math.min(7, distance * 0.00074))
      camera.fov = pose.fov
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const density = air(t)
      fog.density = (density * 0.00265) / (1 + Math.max(0, eye.y - 8) * 0.0105)
      fog.color.copy(dark).lerp(orange, density)
      ambient.intensity = 0.45 + 0.63 * density
      light.color.copy(white).lerp(warm, density)
      light.intensity = 3.5 + 0.12 * density
      light.target.position.copy(target)
      light.position.copy(target).addScaledVector(sunAxis(t), 220)
      const r = Math.min(153, Math.max(14, distance * 1.04))
      Object.assign(light.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 540 })
      light.shadow.camera.updateProjectionMatrix()
      light.shadow.intensity = 0.94 * (1 - smooth(220, 580, distance))
      light.shadow.needsUpdate = distance < 580
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      haze(t, eye)
      sky.update(t, camera)
      cloud(t, camera, height)
      ground(t, camera, height)
      tower.update(t)
      crowd.update(t, camera)
      return 0.18 + 0.8 * smooth(7, 39, t) - 0.68 * smooth(45, 55, t) + 0.66 * smooth(55, 72, t)
    },
    dispose() {
      tower.dispose()
      crowd.dispose()
      light.shadow.dispose()
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) {
          if (o instanceof T.InstancedMesh) o.dispose()
          o.geometry.dispose()
          for (const mat of [o.material].flat()) mat.dispose()
        }
      })
      for (const a of assets) a.dispose()
    },
  }
}
