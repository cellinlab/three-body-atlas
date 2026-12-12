import * as T from 'three'
import type { Exhibit } from '../../core/types'
import { smooth } from '../../core/time'
import { landscape, sunDirection } from './landscape'
import { sunlight, standards } from './light'
import { createArray } from './array'
import { createArchitecture } from './architecture'
import { createCouriers } from './couriers'
import { createLogic, gateIndex, status, columns, cx, cz, memberX, memberZ, gateLevel } from './logic'
import { director, points, center, subject, focus, closest } from './camera'
import { compose } from './music'

export async function createExhibit(): Promise<Exhibit> {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(46, 1, 0.06, 42000)
  const textures = new T.TextureLoader().setPath(import.meta.env.BASE_URL + 'textures/')
  const [dawn, dirt] = await Promise.all(
    ['dawn.webp', 'loess.webp'].map((src) => textures.loadAsync(src))
  )
  const bits = createLogic()
  const env = landscape(dawn, dirt, bits, scene)
  const array = createArray(bits, sunDirection)
  const tower = createArchitecture()
  const riders = createCouriers()
  const standardsField = standards()
  scene.add(tower.group, array.group, riders.group, standardsField.mesh)
  const hour = sunlight(scene, dirt, sunDirection)
  const target = new T.Vector3()
  let now = 0
  return {
    scene,
    camera,
    compose: (ctx) => compose(ctx, camera),
    explore: {
      points,
      subject,
      position: center,
      focus,
      closest,
      entry: { id: 'demo', name: '试试与门' },
      tips: '点阵中任意一组查看信号　·　白旗 0　黑旗 1　·　滚轮缩放　·　WASD 飞行',
      help: '点「试试与门」，切换 00、01、11、10。白旗代表 0，黑旗代表 1。前排两人举旗，后排一人看清两面旗后给出结果。<br>点选旗阵中的一组，再点「看结果」回放这一门的动作。「下一门」沿列移动，「总和」跳到整列运算结束。<br>拖动旋转 · 滚轮缩放 · WASD 飞行 · Q / E 升降<br>总线视角可跟随信使，按 C 接回导演镜头。<br><br>取材自刘慈欣《三体》第 17 章。用八位加法演示旗语计算，骑队展示信息运输。远处以旗色密度表现整片阵列。',
      readout: (id, t) => status(id, t, bits),
      markers(id, t) {
        const i = gateIndex(id)
        if (i < 0) return []
        const c = cx(i % columns),
          r = cz(Math.floor(i / columns))
        if (camera.position.distanceToSquared(new T.Vector3(c, 1.38, r)) > 16 ** 2) return []
        const entries = memberX
          .map((dx, k) => {
            const p = new T.Vector3(c + dx, 1.96, r + memberZ[k]).project(camera)
            const flag = gateLevel(bits, i, k, t)
            return {
              x: (p.x + 1) * 0.5,
              y: (1 - p.y) * 0.5,
              z: p.z,
              label: (k === 2 ? '出 ' : '入 ') + (flag < 0.001 ? '0' : flag > 0.999 ? '1' : '…'),
            }
          })
          .filter((p) => p.z < 1 && p.z > -1 && p.y > 0.06 && p.y < 0.75 && p.x > 0.04 && p.x < 0.96)
        return entries.filter((a, i) =>
          entries
            .slice(i + 1)
            .every((b) => Math.abs(a.x - b.x) * camera.aspect > 0.074 || Math.abs(a.y - b.y) > 0.05)
        )
      },
      label(id) {
        return (
          points.find((p) => p.id === id)?.name ??
          (id === 'drum' ? '大鼓' : gateIndex(id) >= 0 ? '逻辑门 ' + (gateIndex(id) + 1) : '自由飞行')
        )
      },
      cameraPose: () => ({ eye: camera.position.toArray(), target: target.toArray(), fov: camera.fov }),
      pick(p) {
        const caster = new T.Raycaster()
        caster.setFromCamera(p, camera)
        const ray = caster.ray
        const hit = caster.intersectObject(tower.group, true)[0]
        const person = array.hit(caster)
        let nearest = person?.distance ?? Infinity,
          id = person?.id ?? null
        if (hit && hit.distance < nearest && Math.abs(hit.point.x) < 18 && Math.abs(hit.point.z) < 19) {
          nearest = hit.distance
          id = hit.point.distanceTo(center('drum', now)!) < 1.75 ? 'drum' : 'tower'
        }
        const rider = ray.intersectSphere(new T.Sphere(center('rider', now)!, 1.65), new T.Vector3())
        return rider && rider.distanceTo(ray.origin) < nearest ? 'rider' : id
      },
    },
    frame(t, aspect, view, _pixels, renderer) {
      now = standardsField.t.value = hour.value = t
      const pose = view.pose ?? director(t, aspect)
      target.fromArray(pose.target)
      camera.position.fromArray(pose.eye)
      camera.aspect = aspect
      camera.fov = pose.fov
      camera.near = Math.max(0.042, Math.min(6, camera.position.y * 0.002))
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      env.update(t, camera.position, target)
      array.update(camera, t, gateIndex(view.focus ?? ''))
      tower.update(t)
      riders.update(t)
      return (
        0.14 +
        0.28 * smooth(6, 11, t) +
        0.39 * smooth(21, 31, t) +
        0.18 * smooth(45, 56, t) -
        0.95 * smooth(62, 72, t)
      )
    },
    dispose() {
      standardsField.dispose()
      array.dispose()
      tower.dispose()
      riders.dispose()
      env.dispose()
      scene.remove(tower.group, riders.group)
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Points) {
          obj.geometry.dispose()
          for (const m of [obj.material].flat()) m.dispose()
        }
      })
    },
  }
}
