import * as T from 'three'
import { createOperators, operatorHeight, type Operator } from './operators.ts'
import {
  closestGate,
  columns,
  rows,
  cx,
  cz,
  memberX,
  memberZ,
  example,
  gateLevel,
  demonstration,
  gateKey,
} from './logic.ts'

// The middle and long shots use the exact same footprints, heights and
// signal state as the articulated operators. No separate movie crowd.
function batch(low: boolean, limit: number) {
  const xyz: number[] = [],
    col: number[] = [],
    parts: number[] = []
  function point(x: number, y: number, z: number, tint: number, part: number) {
    xyz.push(x, y, z)
    const c = new T.Color(tint)
    col.push(c.r, c.g, c.b)
    parts.push(part)
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    part = 0
  ) {
    const corners = [
      [x, y, z],
      [x + w, y, z + d],
      [x + w, y + h, z + d],
      [x, y + h, z],
    ]
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const v = corners[j]
      point(v[0], v[1], v[2], c, part)
    }
  }
  function form(y: number, h: number, r: number, top: number, c: number, n: number, sx = 0, part = 0) {
    for (let j = 0; j < n; j++) {
      const at = (k: number, t: number) => {
        const a = (k * Math.PI * 2) / n,
          rad = t ? top : r
        point(sx + Math.sin(a) * rad, y + h * t, Math.cos(a) * rad * 0.76, c, part)
      }
      at(j, 0)
      at(j + 1, 0)
      at(j, 1)
      at(j + 1, 0)
      at(j + 1, 1)
      at(j, 1)
      // The tops of shoulders are visible even in the distant overhead shot.
      at(j, 1)
      at(j + 1, 1)
      point(sx, y + h, 0, c, part)
    }
  }
  if (low) {
    form(0, 1.47, 0.17, 0.255, 0x372922, 4)
    form(1.47, 0.32, 0.115, 0.093, 0x30201a, 3)
  } else {
    for (const side of [-1, 1]) {
      form(0, 0.64, 0.088, 0.112, 0x443028, 5, 0.105 * side)
      form(0.1, 0.22, 0.093, 0.091, 0x251a17, 4, 0.105 * side)
      form(0, 0.76, 0.069, 0.049, 0x802e1a, 5, 0, side)
    }
    form(0.53, 0.5, 0.293, 0.177, 0x483029, 6)
    form(0.6, 0.285, 0.297, 0.22, 0x3b312b, 6)
    form(0.94, 0.56, 0.192, 0.245, 0x342f2c, 7)
    form(0.948, 0.077, 0.216, 0.205, 0x81472a, 7)
    form(1.4, 0.12, 0.246, 0.135, 0x742618, 7)
    form(1.5, 0.205, 0.095, 0.137, 0xab6143, 6)
    form(1.684, 0.118, 0.137, 0.091, 0x211916, 6)
    form(1.791, 0.079, 0.063, 0.056, 0x211916, 5)
  }
  for (const j of [-1, 1]) {
    panel(-0.013, -0.09, 0, 0.026, 0.906, 0, 0x72462a, j * 2)
    if (!low) panel(0, -0.09, -0.013, 0, 0.906, 0.026, 0x72462a, j * 2)
    const cuts = low ? 1 : 3
    for (let i = 0; i < cuts; i++)
      panel(
        (i * 0.396) / cuts,
        0.437,
        (-i * 0.06) / cuts,
        0.396 / cuts,
        0.319,
        -0.06 / cuts,
        j < 0 ? 0x1b1e24 : 0xf3e8d0,
        j * 3
      )
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const state = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(
    T.DynamicDrawUsage
  )
  geo.setAttribute('op', state)
  const now = { value: 0 }
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true, flatShading: true })
  function bend(shader: { vertexShader: string; uniforms: Record<string, unknown> }) {
    shader.uniforms.now = now
    shader.vertexShader =
      `
     attribute vec4 op;
     attribute float part;
     uniform float now;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     vec3 transformed=position;
     if(part!=0.){
       float side=sign(part);
       float k=side<0.?op.z:1.-op.z;
       // Match the close model's different reaches for the two flags.
       float arc=4.*k*(1.-k);
       float arm=mix(2.72,side<0.?.216:.49,k);
       float reach=.58+k*(side<0.?-.048:.003);
       vec3 hand=vec3(side*(.341-.125*arc),1.405+reach*cos(arm),-reach*sin(arm));
       float a=.031+3.029*(1.-k);
       if(abs(part)<1.5){
          vec3 shoulder=vec3(side*.20,1.40,0.);
          vec3 along=normalize(hand-shoulder);
          vec3 p=normalize(cross(vec3(1.,0.,0.),along));
          vec3 q=normalize(cross(along,p));
          transformed=mix(shoulder,hand,position.y/.76)+q*position.x+p*position.z;
       }else{
          float ripple=sin(now*4.1-op.x*1.2-op.y*.35-position.x*11.);
          if(abs(part)>2.5){
            transformed.z+=position.x*(.138*ripple-.12);
            transformed.y-=.11*position.x;
          }
          transformed.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*transformed.yz;
          transformed+=hand;
       }
     }
     transformed=transformed*op.w+vec3(op.x,0.,op.y);
    `
      )
  }
  mat.onBeforeCompile = bend
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  depth.onBeforeCompile = bend
  const mesh = new T.Mesh(geo, mat)
  mesh.customDepthMaterial = depth
  mesh.frustumCulled = false
  mesh.castShadow = !low
  mesh.receiveShadow = !low
  let n = 0
  return {
    mesh,
    begin() {
      n = 0
    },
    put(x: number, z: number, signal: number, scale: number) {
      if (n < limit) state.setXYZW(n++, x, z, signal, scale)
    },
    finish(t: number) {
      now.value = t
      mesh.visible = n > 0
      geo.instanceCount = n
      state.clearUpdateRanges()
      if (n) state.addUpdateRange(0, n * 4)
      state.needsUpdate = true
    },
    dispose() {
      depth.dispose()
    },
  }
}

export function createArray(bits: Uint8Array, sun: T.Vector3) {
  const group = new T.Group()
  const high = createOperators(60)
  const mid = batch(false, 5100),
    far = batch(true, 94000)
  const persons: Operator[] = []
  const sphere = new T.Sphere(new T.Vector3(), 2)
  // At sunrise a nearby flag can cast a shadow nearly ten metres long.
  // Extend the culling volume along that shadow for off-screen casters.
  const shadowOffset = new T.Vector3(sun.x, 0, sun.z).multiplyScalar(-1.4 / sun.y)
  const shadow = new T.Sphere(new T.Vector3(), sphere.radius + shadowOffset.length())
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4()
  const xv = Array.from({ length: columns }, (_, i) => cx(i)),
    zv = Array.from({ length: rows }, (_, i) => cz(i))
  const picks: string[] = []
  const nearby: { i: number; distance: number }[] = []
  group.add(high.group, mid.mesh, far.mesh)
  function update(camera: T.PerspectiveCamera, t: number, focus: number) {
    const eye = camera.position
    mid.begin()
    far.begin()
    persons.length = picks.length = nearby.length = 0
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    )
    for (let k = 0; k < 3; k++) {
      const p = example[k]
      if (eye.distanceTo(sphere.center.set(p.x, 1, p.z)) < 220) {
        persons.push({ ...p, role: k, seed: k + 3121, black: demonstration(t, k) })
        picks.push('demo')
      }
    }
    const radius = 184
    const add = (i: number, mode: number) => {
      const r = Math.floor(i / columns),
        c = i % columns
      for (let k = 0; k < 3; k++) {
        const x = xv[c] + memberX[k],
          z = zv[r] + memberZ[k],
          seed = 3 * i + k
        const level = gateLevel(bits, i, k, t)
        if (mode === 2) {
          persons.push({ x, z, seed, role: k, black: level })
          picks.push(gateKey(i))
        } else (mode === 1 ? mid : far).put(x, z, level, operatorHeight(seed))
      }
    }
    if (eye.y < radius) {
      const ySq = (eye.y - 1.4) ** 2
      const minR = Math.max(0, Math.floor((eye.z + 3000 - radius) / 60) * 40)
      const maxR = Math.min(rows, Math.ceil((eye.z + 3000 + radius) / 60) * 40)
      const block = (x: number) => 50 + (Math.sign(x) * Math.max(0, Math.abs(x) - 48)) / 59.04
      const minC = Math.max(0, Math.floor(block(eye.x - radius)) * 25),
        maxC = Math.min(columns, Math.ceil(block(eye.x + radius)) * 25)
      for (let r = minR; r < maxR; r++) {
        const rowSq = (zv[r] - eye.z) ** 2 + ySq
        if (rowSq > radius * radius) continue
        for (let c = minC; c < maxC; c++) {
          const i = r * columns + c
          const d = (xv[c] - eye.x) ** 2 + rowSq
          if (d > radius * radius) continue
          sphere.center.set(xv[c], 1.4, zv[r])
          if (i !== focus && !frustum.intersectsSphere(sphere)) {
            if (d < 44 ** 2) {
              shadow.center.addVectors(sphere.center, shadowOffset)
              if (frustum.intersectsSphere(shadow)) add(i, 1)
            }
            continue
          }
          if (d < 15 * 15 || i === focus) {
            nearby.push({ i, distance: i === focus ? -1 : d })
            continue
          }
          // Stagger changes by gate rather than replacing an entire ring
          // at once. The same column and row always give the same thresholds.
          const hash = Math.imul(i ^ (i >>> 12), 0x9e3779b1)
          const blend = ((hash ^ (hash >>> 16)) & 0xffff) / 65535
          if (d > (radius - 52 * blend) ** 2) continue
          add(i, d < (32 + 12 * blend) ** 2 ? 1 : 0)
        }
      }
      nearby.sort((a, b) => a.distance - b.distance)
      for (const { i } of nearby) {
        add(i, persons.length < 60 ? 2 : 1)
      }
    }
    high.update(persons, t)
    mid.finish(t)
    far.finish(t)
  }
  function hit(caster: T.Raycaster) {
    const h = high.hit(caster)
    if (h) return { id: picks[h.owner], distance: h.distance }
    const ray = caster.ray
    if (Math.abs(ray.direction.y) < 0.00001) return
    const d = (1.36 - ray.origin.y) / ray.direction.y
    if (d < 0) return
    const point = ray.at(d, new T.Vector3())
    const i = closestGate(point.x, point.z)
    if (i >= 0) return { id: gateKey(i), distance: d }
  }
  return {
    group,
    update,
    hit,
    dispose() {
      group.remove(high.group)
      high.dispose()
      mid.dispose()
      far.dispose()
    },
  }
}
