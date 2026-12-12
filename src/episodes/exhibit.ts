import * as T from 'three'
import type { Pose } from '../core/free'
import type { Exhibit, Inspection } from '../core/types'
import { soundtrack } from './soundtracks.ts'

interface Stage {
  id: string
  scene: T.Scene
  camera: T.PerspectiveCamera
  director(t: number, aspect: number): Pose
  explore: Omit<Inspection, 'cameraPose'>
  update(
    t: number,
    camera: T.PerspectiveCamera,
    height: number,
    renderer: T.WebGLRenderer
  ): number | void
  dispose?(): void
}

// A single lens and absolute clock drive playback, exploration and offline rendering.
export function exhibit(stage: Stage): Exhibit {
  const { scene, camera } = stage
  const target = new T.Vector3()
  return {
    scene,
    camera,
    compose: soundtrack(stage.id, camera),
    explore: {
      ...stage.explore,
      cameraPose: () => ({ eye: camera.position.toArray(), target: target.toArray(), fov: camera.fov }),
    },
    frame(t, aspect, view, height, renderer) {
      const pose = view.pose ?? stage.director(t, aspect)
      target.fromArray(pose.target)
      camera.position.fromArray(pose.eye)
      camera.aspect = aspect
      camera.fov = pose.fov
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      return stage.update(t, camera, height, renderer) ?? 0.5
    },
    dispose() {
      stage.dispose?.()
      const resources = new Set<{ dispose(): void }>()
      scene.traverse((o) => {
        if (o instanceof T.Light && o.shadow) resources.add(o.shadow)
        if (o instanceof T.InstancedMesh || o instanceof T.BatchedMesh) resources.add(o)
        if (
          o instanceof T.Mesh ||
          o instanceof T.Line ||
          o instanceof T.Points ||
          o instanceof T.Sprite
        ) {
          if (!(o instanceof T.Sprite)) resources.add(o.geometry)
          for (const m of [o.material].flat()) {
            for (const v of Object.values(m)) if (v instanceof T.Texture) resources.add(v)
            resources.add(m)
          }
        }
      })
      for (const r of resources) r.dispose()
      scene.clear()
    },
  }
}
