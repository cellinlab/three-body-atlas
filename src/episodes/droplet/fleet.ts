import * as T from 'three'
import { vesselGeometry } from './vessel.ts'
import { spectacle } from './lights.ts'

export const columns = 50,
  rows = 40,
  count = columns * rows
export function shipAt(i: number) {
  const row = Math.floor(i / columns)
  const col = row % 2 === 0 ? i % columns : columns - 1 - (i % columns)
  return new T.Vector3((col - 24.5) * 1.55, 0, (19.5 - row) * 2.15)
}
// Two vessels at the far corner break formation. Their distance is a
// compressed visual convention, like the jump from the probe to the fleet.
export function departure(t: number) {
  return Math.pow(Math.max(0, t - 37), 2) * 0.61
}
export function eventTime(i: number) {
  if (i >= count - 2) return Infinity
  return 34 + (24 * (Math.sqrt(1 + i * 0.019) - 1)) / (Math.sqrt(1 + count * 0.019) - 1)
}

// Box UVs follow the keel along both flanks and the dorsal plates.
function plated(detail: boolean) {
  const geo = vesselGeometry(detail)
  const { position: p, normal: n } = geo.attributes
  const uvs = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const width = Math.abs(n.getX(i)),
      height = Math.abs(n.getY(i))
    const end = Math.abs(n.getZ(i)) > Math.max(width, height)
    uvs.push((end ? x : z) * 1.88 + 0.43, (height > width && !end ? x : y) * 2.25 + 0.42)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  return geo
}
export function createFleet(hull: T.Texture, glint: T.Mesh) {
  hull.wrapS = hull.wrapT = T.RepeatWrapping
  hull.colorSpace = T.SRGBColorSpace
  hull.anisotropy = 8
  const loc = Array.from({ length: count }, (_, i) => shipAt(i))
  const at = loc.map((_, i) => eventTime(i))
  const { group, uniforms } = spectacle(loc, at)
  const runner = new T.Vector3()
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    map: hull,
    bumpMap: hull,
    bumpScale: 0.00085,
    roughness: 0.43,
    metalness: 0.46,
  })
  const ships = [
    new T.InstancedMesh(plated(false), paint, count),
    new T.InstancedMesh(plated(true), paint, 36),
  ]
  for (const s of ships) {
    s.frustumCulled = false
    group.add(s)
  }
  const key = new T.DirectionalLight(0xffead5, 8.2)
  key.position.set(-0.9, 0.82, -0.33)
  const fill = new T.DirectionalLight(0x91c6ff, 1.05)
  fill.position.set(1, 0.42, 0.25)
  group.add(key, fill, new T.HemisphereLight(0xd9e8ff, 0x624231, 0.62))

  const matrix = new T.Matrix4()
  const trailData = new Float32Array(60 * 3)
  const trailGeo = new T.BufferGeometry()
  trailGeo.setAttribute('position', new T.BufferAttribute(trailData, 3))
  const trail = new T.Line(
    trailGeo,
    new T.LineBasicMaterial({ color: 0xc0ecff, transparent: true, opacity: 0.88 })
  )
  trail.frustumCulled = false
  const flash = new T.PointLight(0xff993b, 12, 8)
  // Keep the same specular mesh through the cut. We exaggerate its image
  // size during the brief tracking shot so its outline remains visible.
  glint.scale.setScalar(0.059)
  const tangent = new T.Vector3(),
    forward = new T.Vector3(-1, 0, 0)
  group.add(trail, flash, glint)
  const temp = new T.Vector3()
  function positionAt(t: number) {
    const factor = 1 + ((Math.sqrt(1 + count * 0.019) - 1) * Math.max(0, t - 34)) / 24
    const u = Math.min(count - 3.001, (factor * factor - 1) / 0.019)
    return temp.lerpVectors(loc[Math.floor(u)], loc[Math.floor(u) + 1], u % 1)
  }
  function update(t: number, camera: T.Camera, pixelHeight: number) {
    uniforms.time.value = t
    uniforms.pixels.value = pixelHeight
    ships[0].count = ships[1].count = 0
    for (let i = 0; i < count; i++) {
      if (t >= at[i]) continue
      const p = runner.copy(loc[i])
      if (i >= count - 2) p.z -= departure(t)
      const detail = p.distanceToSquared(camera.position) < 91 && ships[1].count < 36
      const batch = ships[detail ? 1 : 0]
      matrix.makeTranslation(p.x, p.y, p.z)
      batch.setMatrixAt(batch.count++, matrix)
    }
    for (const s of ships) s.instanceMatrix.needsUpdate = true
    trail.visible = flash.visible = glint.visible = t >= 34 && t < 58
    if (trail.visible) {
      for (let i = 0; i < 60; i++) positionAt(t - 0.004 - i * 0.0016).toArray(trailData, i * 3)
      trailGeo.attributes.position.needsUpdate = true
      glint.position.copy(positionAt(t))
      tangent.copy(positionAt(t + 0.0005)).sub(glint.position)
      if (tangent.lengthSq() > 1e-10) glint.quaternion.setFromUnitVectors(forward, tangent.normalize())
      else glint.quaternion.identity()
      flash.position.copy(glint.position)
      flash.position.y = 1
    }
  }
  return { group, update, liveCount: () => ships[0].count + ships[1].count }
}
