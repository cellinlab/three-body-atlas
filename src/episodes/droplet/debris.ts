import * as T from 'three'
import { randomSource, smooth } from '../../core/time'

// These glints are intentionally scarce. The silhouette has to remain legible
// even when the viewer swings the camera around to the night side.
export function debris() {
  const rng = randomSource(682)
  const shards = Array.from({ length: 440 }, () => {
    const angle = rng() * 2 * Math.PI
    const r = 1.66 + Math.pow(rng(), 0.51) * 7.2
    const size = 0.003 + Math.pow(rng(), 4) * 0.061
    const tint = rng()
    return {
      base: new T.Vector3(
        -0.48 + Math.cos(angle) * r,
        0.5 + Math.sin(angle) * r * 0.73,
        -0.86 + rng() * 4.2
      ),
      scale: new T.Vector3(size * 0.2, size * (0.7 + rng()), size * 0.42),
      drift: new T.Vector3((rng() - 0.5) * 0.072, (rng() - 0.5) * 0.041, (rng() - 0.4) * 0.095),
      tint: new T.Color(tint > 0.74 ? 0xff844c : tint > 0.25 ? 0x8ea0ae : 0x303944),
      angle,
      spin: 0.06 + rng() * 0.76,
    }
  })
  const geo = new T.TetrahedronGeometry()
  const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  const instances = new T.InstancedMesh(geo, mat, shards.length)
  instances.frustumCulled = false
  const dummy = new T.Object3D()
  const color = new T.Color()
  function update(time: number) {
    instances.visible = time >= 60 && time < 71
    if (!instances.visible) return
    const t = time - 60
    mat.opacity = 1 - smooth(4, 11, t)
    shards.forEach(({ angle, base, drift, spin, scale, tint }, i) => {
      dummy.position.copy(base).addScaledVector(drift, t)
      dummy.scale.copy(scale)
      dummy.rotation.set(angle, spin * t + angle, t * 0.31 + angle)
      dummy.updateMatrix()
      instances.setMatrixAt(i, dummy.matrix)
      const glint = Math.pow(Math.abs(Math.sin(3 * angle + spin * t)), 20)
      instances.setColorAt(i, color.copy(tint).multiplyScalar(0.24 + glint * 1.9))
    })
    instances.instanceMatrix.needsUpdate = true
    instances.instanceColor!.needsUpdate = true
  }
  return { instances, update }
}
