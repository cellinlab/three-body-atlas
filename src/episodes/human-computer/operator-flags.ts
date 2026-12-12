import * as T from 'three'
import { linen } from './operator-material.ts'

// Cloth is attached to the actual rod matrix on its hoist edge. A travelling
// fold moves from that fixed edge towards the fly. Build world-space vertices
// for both the visible and shadow pass from the same absolute-time function.
export function textiles(capacity: number) {
  const u = [0, 0.024, 0.116, 0.21, 0.305, 0.4, 0.497, 0.597, 0.699, 0.797, 0.89, 0.976, 1]
  const v = [0, 0.033, 0.191, 0.347, 0.51, 0.67, 0.821, 0.966, 1]
  const area = u.length * v.length
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(2 * area * capacity * 3), 3)
  position.setUsage(T.DynamicDrawUsage)
  const colors: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  for (let k = 0; k < capacity * 2; k++) {
    const base = new T.Color(k % 2 ? 0xf3e8d0 : 0x1b1e24)
    for (let j = 0; j < v.length; j++)
      for (let i = 0; i < u.length; i++) {
        const index = k * area + j * u.length + i
        uv.push(u[i], v[j])
        const hem = i === 0 || i === u.length - 1 || j === 0 || j === v.length - 1
        const gain = hem ? (k % 2 ? 0.61 : 1.83) : 0.94 + 0.06 * Math.sin(j * 20 + i * 42)
        colors.push(base.r * gain, base.g * gain, base.b * gain)
        if (i > 0 && j > 0)
          indices.push(
            index - u.length - 1,
            index - 1,
            index - u.length,
            index - 1,
            index,
            index - u.length
          )
      }
  }
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('weave', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const material = linen()
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  function put(id: number, m: T.Matrix4, phase: number, time: number, q: number) {
    const e = m.elements
    const scale = Math.hypot(e[4], e[5], e[6])
    // The fly curls back towards the operator on the upswing. The
    // lower corner never falls below the ferrule even in a full gust.
    const sweep = 4 * q * (1 - q)
    const tug = sweep * sweep
    const flutter = phase - time * 9.3
    const wind = phase * 0.43 - time * 3.9
    for (let j = 0; j < v.length; j++) {
      const h = 0.756 - v[j] * 0.319
      const x = e[12] + h * e[4],
        y = e[13] + h * e[5],
        z = e[14] + h * e[6]
      for (let i = 0; i < u.length; i++) {
        const s = u[i]
        const ripple = 9.4 * s + flutter + 0.57 * v[j]
        const caress = wind + 3.65 * s + v[j] * 0.44
        const rise = 0.024 * Math.sin(caress) + 0.012 * Math.cos(ripple)
        const curl = 0.029 * Math.sin(ripple) + 0.048 * Math.sin(caress)
        // Keep the free end's arc length close to 42 cm, including folds.
        const length = (0.396 - 0.012 * Math.cos(ripple) * Math.cos(ripple)) * (1 - 0.66 * tug)
        const wake = tug * (0.104 + 0.162 * v[j])
        position.setXYZ(
          id * area + j * u.length + i,
          x + s * scale * length,
          y + s * scale * (rise - 0.046 * s - 0.225 * tug),
          z + s * scale * (curl - 0.084 + wake)
        )
      }
    }
  }
  function sync(n: number) {
    const active = 2 * n * area * 3
    const count = 2 * n * (u.length - 1) * (v.length - 1) * 6
    geometry.setDrawRange(0, count)
    position.clearUpdateRanges()
    position.addUpdateRange(0, active)
    position.needsUpdate = true
    geometry.computeVertexNormals()
    const normals = geometry.getAttribute('normal') as T.BufferAttribute
    normals.clearUpdateRanges()
    normals.addUpdateRange(0, active)
    normals.setUsage(T.DynamicDrawUsage)
  }
  return {
    mesh,
    verticesPerOperator: 2 * area,
    put,
    sync,
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
