import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { exhibit } from '../exhibit.ts'
import { farm } from './farm.ts'
import { eden, fishPosition, dewPosition, gatePosition, transfer } from './eden.ts'
import { v, visit, lens } from './craft.ts'

export function director(t: number, a: number) {
  const shot = (eye: T.Vector3, center: T.Vector3, fov: number, fit = 0.95) =>
    lens(a, eye, center, fov, fit)
  if (t < 9) {
    const u = t / 9
    return shot(v(4 + 2 * u, 1.68 + 2.35 * u, 33 - 17 * u), v(0, 3.5, 0), 44)
  }
  if (t < 18) {
    const u = (t - 9) / 9
    return shot(
      v(-7 + 9 * u, 1.59 + 0.93 * u, 12.5 - 5.74 * u),
      v(1.58 * u, 2.06 - 0.17 * u, 3.37),
      61 - 6 * u
    )
  }
  if (t < 26) {
    const u = smooth(17.4, 26.2, t)
    const h = 24 * Math.pow(68, u)
    return shot(v(-h * (0.42 - 0.32 * u), h, 0.84 * h - 0.46 * h * u), v(), 50 + 22 * u)
  }
  if (t < 34) {
    const u = (t - 26) / 8
    return shot(v(8 - 4 * u, 1.32 + 0.32 * u, 33 - 4 * u), v(-0.3, 4.77, 0), 43)
  }
  if (t < 48) {
    const u = (t - 34) / 14
    return shot(v(8 - 11 * u, 5.85 - 2.2 * u, 22 - 11 * u), gatePosition(), 61 - 9 * u)
  }
  if (t < 57) {
    const u = smooth(47, 58, t)
    const dist = 6.87 * Math.pow(0.366, u)
    const angle = -0.37 + 0.66 * u
    return shot(
      v(Math.sin(angle) * dist, 0.72 - 0.68 * u, Math.cos(angle) * dist),
      v(-0.35 * (1 - u), 0, 0),
      48
    )
  }
  if (t < 65) {
    const u = (t - 57) / 8
    const p = fishPosition(t)
    return shot(p.clone().add(v(-0.14 + 0.28 * u, 0.081, 0.803)), p, 39 + 0.7 * Math.sin(u * 6.28))
  }
  const u = smooth(65, 73, t)
  const p = dewPosition(t)
  return shot(p.clone().add(v(0.034 - 0.08 * u, 0.05 - 0.094 * u, 0.326 - 0.172 * u)), p, 41)
}

export async function createExhibit() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.009, 13000)
  const meadow = farm(scene),
    star = eden(scene),
    air = transfer(scene)
  const ambient = new T.HemisphereLight(0xe1f0ff, 0xffd1a1, 2.1)
  scene.add(ambient)
  const { watch, explore } = visit(
    camera,
    {
      house: {
        name: '白屋',
        where: () => v(0, 2.91, 1),
        eye: v(-5, 2.4, 16),
        angle: 45,
        time: 12,
        span: [0, 34],
        detail: '一千米见方',
      },
      door: {
        name: '回归',
        where: gatePosition,
        eye: v(3, 0.54, 13),
        angle: 54,
        time: 42,
        span: [34, 48],
        detail: '空气流失',
      },
      sphere: {
        name: '生态球',
        where: () => v(),
        eye: v(0.5, 0.27, 2.84),
        angle: 47,
        time: 55,
        span: [48, 72],
        detail: '五公斤',
      },
      fish: {
        name: '小鱼',
        where: fishPosition,
        eye: v(0.05, 0.08, 0.54),
        angle: 37,
        time: 61,
        span: [57, 65],
        detail: '两团水之间',
      },
      dew: {
        name: '露珠',
        where: dewPosition,
        eye: v(-0.05, 0.05, 0.23),
        angle: 41,
        time: 68,
        span: [65, 72],
        detail: '零重力',
      },
    },
    { id: 'sphere', name: '看生态球' },
    (t) => (t < 34 ? 'house' : t < 48 ? 'door' : t < 57 ? 'sphere' : t < 65 ? 'fish' : 'dew'),
    '点「白屋」转动观察窗帘、溪水和农用机器人。选「生态球」后，滚轮可以穿过透明外壳，也可以直接选「小鱼」「露珠」并按空格跟随。<br><br>取材自刘慈欣《三体Ⅲ·死神永生》。远处的田园用有限重复表现封闭空间。物质归还经过时间压缩，水珠采用近似反射。生态球部分使用独立的微距比例。'
  )
  explore.space = (t) => (t < 34 ? 'farm' : t < 48 ? 'door' : 'sphere')
  watch(meadow.home, 'house')
  watch(air.gate, 'door')
  watch(star.fish, 'fish')
  watch(star.dew, 'dew')
  const grab = explore.pick
  const cast = new T.Raycaster()
  explore.pick = (p) => {
    const hit = grab(p)
    if (hit) return hit
    if (star.g.visible) {
      cast.setFromCamera(p, camera)
      if (cast.intersectObject(star.shell).length) return 'sphere'
    }
    return null
  }
  explore.closest = (p, t) =>
    t < 34 && p.eye[1] < 0.13 ? { ...p, eye: [p.eye[0], 0.13, p.eye[2]] } : p
  return exhibit({
    id: 'universe-647',
    scene,
    camera,
    director,
    explore,
    update(t, camera, h, renderer) {
      camera.near = t >= 48 ? 0.00054 : Math.max(0.036, camera.position.y * 0.001)
      camera.far = t >= 48 ? 1250 : 18000
      camera.updateProjectionMatrix()
      const dark = smooth(25.7, 27.6, t) * (1 - smooth(32.8, 34, t))
      ambient.intensity = t >= 48 ? 0.29 : 1.68 - 1.24 * dark
      ambient.color.set(0xe3edff).lerp(new T.Color(0x4588ff), dark)
      meadow.update(t, renderer)
      air.update(t, h)
      star.update(t, camera)
      return t < 34 ? 0.38 : t < 48 ? 0.32 + 0.55 * Math.sin(((t - 34) / 14) * Math.PI) : 0.17
    },
  })
}
