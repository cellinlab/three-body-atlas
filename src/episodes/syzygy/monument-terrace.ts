import * as T from 'three'
import { Works, type P, patina } from '../human-computer/architecture-mesh.ts'
import { randomSource, smooth } from '../../core/time.ts'
import { drift, rise } from './physics.ts'

export const floor = 23 / 7
const ash = 0x8c806e,
  flint = 0x524b48,
  clay = 0xc5a575,
  slate = 0x676059
const inlay = 0xa98950
const taper = 3.05

// Corners, shoulders and chipped edges are a part of the geometry. The
// silhouettes survive separation and cast the same shadows as the stones.
function ashlar() {
  const b = new Works()
  const point = (i: number, y: number, inset: number): P => {
    const x = [-0.465, 0.465, 0.5, 0.5, 0.463, -0.463, -0.5, -0.5][i]
    const z = [0.5, 0.5, 0.464, -0.464, -0.5, -0.5, -0.464, 0.464][i]
    return [x * (1 - inset), y, z * (1 - inset)]
  }
  for (const sign of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      const a = sign > 0 ? i : j,
        c = sign > 0 ? j : i
      const top = (k: number) => point(k, sign * 0.5, 0.036)
      const edge = (k: number) => point(k, sign * 0.451, 0)
      b.face([0, sign * 0.5, 0], top(a), top(c), null, 0xffffff, sign > 0 ? 1 : 0.75)
      b.face(edge(a), edge(c), top(c), top(a), 0xffffff, 0.85)
      if (sign === 1)
        b.face(point(a, -0.451, 0), point(c, -0.451, 0), edge(c), edge(a), 0xffffff, i % 2 ? 0.8 : 1)
    }
  return b.geometry()
}

type Piece = {
  center: T.Vector3
  scale: T.Vector3
  tint: T.Color
  axis: T.Vector3
  spin: number
  escape: T.Vector3
  delay: number
  inertia: number
  split: number
}

export function terrace() {
  const random = randomSource(682)
  const stones: Piece[] = []
  const add = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    gain = 1
  ) => {
    const weight = 0.58 + 0.42 * Math.min(1, Math.cbrt(w * h * d) / 1.9)
    const col = new T.Color(color).multiplyScalar((0.74 + 0.39 * random()) * gain)
    // Separation begins between courses, with lateral spreading pulling
    // the neighbouring blocks apart before they start to spin.
    stones.push({
      center: new T.Vector3(x, y, z),
      scale: new T.Vector3(w * 0.993, h * 0.993, d * 0.993),
      tint: col,
      axis: new T.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
      spin: (0.033 + 0.19 * random()) / weight,
      escape: new T.Vector3(
        0.071 * x + random() * 0.75 - 0.375,
        0.17 * random(),
        0.071 * z + random() * 0.75 - 0.375
      ),
      delay: 21.45 + 3.05 * (1 - y / 23) + random() * 0.75 + 0.21 * Math.cos(x + z),
      inertia: 0.97 + 0.09 * random(),
      split: 0.88 + 0.21 * random(),
    })
  }

  for (let level = 0; level < 7; level++) {
    const y = floor * level
    const span = 29.9 - level * taper,
      inner = span - taper
    const stairs = 3.61
    const boundaries = [0, 0.46, 1.62, 2.868, 3.04, floor]
    for (let layer = 0; layer < 5; layer++) {
      const h = boundaries[layer + 1] - boundaries[layer]
      const base = y + boundaries[layer] + 0.5 * h
      const rim = layer >= 3
      const color = [slate, ash, ash, flint, clay][layer]
      const reach = span - [0, 0.06, 0.16, 0.034, 0.01][layer]
      const width = reach - inner
      function course(s0: number, s1: number, side: number, flip: boolean) {
        const count = Math.max(1, Math.round((s1 - s0) / (rim ? 3.46 : 2.6)))
        const pitch = (s1 - s0) / count
        let start = s0
        for (let j = 0; j < count; j++) {
          const end = j === count - 1 ? s1 : s0 + pitch * (j + 1 + 0.41 * (random() - 0.5))
          const x = (end + start) / 2,
            z = side * (inner + width / 2)
          if (flip) add(z, base, x, width, h, end - start, color)
          else add(x, base, z, end - start, h, width, color)
          start = end
        }
      }
      course(-reach, reach, -1, false)
      course(-reach, -stairs, 1, false)
      course(stairs, reach, 1, false)
      for (const sign of [-1, 1]) course(-inner, inner, sign, true)
    }
    // Packing material inside the facing stones, revealed as each upper
    // terrace breaks free. Narrow joins prevent shafts of light at rest.
    const n = Math.round(inner / 3.1)
    const pitch = (2 * inner) / n
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = -inner + (i + 0.5) * pitch,
          z = -inner + (j + 0.5) * pitch
        const top = level === 6
        add(x, y + floor * 0.5 - (top ? 0.13 : 0), z, pitch, floor - (top ? 0.26 : 0), pitch, ash, 0.82)
      }
    if (level === 6) {
      const spacing = (inner * 2) / 14
      for (let j = 0; j < 14; j++)
        for (let i = 0; i < 14; i++) {
          const x = (i - 6.5) * spacing,
            z = (j - 6.5) * spacing
          add(
            x,
            22.87,
            z,
            spacing,
            0.26,
            spacing,
            j === 0 || j === 13 || i === 0 || i === 13 ? slate : ash,
            1.26
          )
        }
    }
    // Ceremonial south stair cut into the wall. The central strip and
    // balustrades continue as a single rising line across all seven tiers.
    for (let j = 0; j < 13; j++) {
      const h = (floor * (j + 1)) / 13,
        z = span - (taper * (j + 0.5)) / 13,
        step = taper / 13
      add(0, y + h * 0.5, z, stairs * 2, h, step, slate)
      for (const sign of [-1, 1]) {
        add(sign * 1.79, y + h + 0.018, z, 2.57, 0.036, step * 1.03, clay)
        add(sign * 3.36, y + h + 0.124, z, 0.48, 0.25, step, ash, 1.2)
      }
      add(0, y + h + 0.058, z, 1, 0.117, step, flint)
      add(0, y + h + 0.13, z, j % 3 === 0 ? 0.75 : 0.28, 0.026, step * 0.85, inlay)
      if (j === 1 || j === 7) {
        for (const sign of [-1, 1]) {
          const x = sign * 3.36
          add(x, y + h + 0.69, z, 0.278, 0.917, 0.32, slate)
          add(x, y + h + 1.12, z, 0.378, 0.085, 0.391, clay)
          add(x, y + h + 1.234, z, 0.233, 0.152, 0.237, flint)
        }
      }
    }
  }

  // Every stone reuses a single piece of geometry. Scatter the seams in
  // local UV space so the weathering follows the individual falling block.
  const geom = ashlar()
  const accents = new Float32Array(4 * stones.length)
  stones.forEach(({ scale }, i) => accents.set([scale.x, scale.y, scale.z, random() * 113], 4 * i))
  geom.setAttribute('fault', new T.InstancedBufferAttribute(accents, 4))
  const map = patina()
  const mat = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.94 })
  const opening = { value: 0 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.opening = opening
    shader.vertexShader =
      `
      attribute vec4 fault;
      varying vec3 pLocal;
      varying vec3 soot;
      varying vec3 faceDirection;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pLocal=position*fault.xyz+vec3(fault.w,fault.w*.14,fault.w*.81);
      faceDirection=abs(normal);
      soot=abs(position)*2.;
    `
      )
    shader.fragmentShader =
      `
      uniform float opening;
      varying vec3 pLocal;
      varying vec3 soot;
      varying vec3 faceDirection;
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 uvStone=faceDirection.y>.61 ? pLocal.xz : (faceDirection.x>.6 ? pLocal.zy:pLocal.xy);
      float layer=texture2D(map,uvStone*vec2(.092,.37)).r;
      float crust=texture2D(map,uvStone*.243).r;
      float grit=texture2D(map,uvStone*1.17).r;
      float stain=texture2D(map,uvStone*vec2(.55,.07)).r;
      float seam=max(min(soot.x,soot.y),min(max(soot.x,soot.y),soot.z));
      float shade=smoothstep(.78,.994,seam+.18*(1.-layer));
      diffuseColor.rgb*=mix(vec3(.67,.62,.59),vec3(1.24,1.23,1.21),smoothstep(.52,.89,layer));
      diffuseColor.rgb*=pow(max(.18,.48*crust+.76*grit+.16*stain),2.45);
      diffuseColor.rgb*=1.-shade*mix(.60,.09,opening);
    `
      )
  }
  const mesh = new T.InstancedMesh(geom, mat, stones.length)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.boundingSphere = new T.Sphere()
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name = '七重石台'
  for (let i = 0; i < stones.length; i++) mesh.setColorAt(i, stones[i].tint)
  const pos = new T.Vector3(),
    q = new T.Quaternion(),
    m = new T.Matrix4(),
    slide = new T.Vector3()
  let unchanged = false
  function update(t: number) {
    if (t <= 19 && unchanged) return
    unchanged = t <= 19
    opening.value = smooth(20, 27, t)
    const cracks = smooth(19, 24, t)
    const bounds = mesh.boundingSphere!
    drift(rise(t, 23), bounds.center).y += 11.5
    let distanceSquared = 0
    for (let i = 0; i < stones.length; i++) {
      const block = stones[i]
      const elapsed = Math.max(0, t - block.delay)
      const lift = rise(t, block.delay) * block.inertia
      const spread = 0.137 * cracks * block.split + 0.69 * elapsed ** 1.4
      pos.copy(block.center).addScaledVector(block.escape, spread)
      pos.y += 0.009 * block.center.y * cracks
      pos.add(drift(lift, slide))
      distanceSquared = Math.max(distanceSquared, pos.distanceToSquared(bounds.center))
      const turn = elapsed * smooth(1.34, 9.5, elapsed)
      q.setFromAxisAngle(block.axis, turn * block.spin)
      mesh.setMatrixAt(i, m.compose(pos, q, block.scale))
    }
    // Refresh both render and picking bounds, even when scrubbing backwards.
    // The largest packing stone has a half-diagonal of less than six metres.
    bounds.radius = Math.sqrt(distanceSquared) + 6
    mesh.instanceMatrix.needsUpdate = true
  }
  return {
    mesh,
    update,
    dispose() {
      mesh.dispose()
      map.dispose()
    },
  }
}
