import * as T from 'three'
import { type Wave, base, idOf } from './crowd-motion.ts'

// The medium and distant figures share their root matrix with the close
// articulated models. Skin their limbs on the GPU as the ranks separate.
export function ranks(fine: boolean, limit: number) {
  const pos: number[] = [],
    rgb: number[] = [],
    parts: number[] = []
  function loft(
    y: number,
    h: number,
    r: number,
    top: number,
    color: number,
    sides: number,
    part = 0,
    offset = 0
  ) {
    const c = new T.Color(color)
    const put = (j: number, u: number, cap = false) => {
      const a = (2 * Math.PI * j) / sides
      const w = cap ? 0 : u ? top : r
      pos.push(Math.sin(a) * w + offset, y + u * h, Math.cos(a) * w * 0.8)
      rgb.push(c.r, c.g, c.b)
      parts.push(part)
    }
    for (let i = 0; i < sides; i++) {
      put(i, 0)
      put(i + 1, 0)
      put(i, 1)
      put(i + 1, 0)
      put(i + 1, 1)
      put(i, 1)
      put(i, 1)
      put(i + 1, 1)
      put(i, 1, true)
      if (fine) {
        put(i, 0)
        put(i, 0, true)
        put(i + 1, 0)
      }
    }
  }
  function panel(x: number, y: number, w: number, h: number, color: number, part: number) {
    const c = new T.Color(color)
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(x + (i === 1 || i === 2 ? w : 0), y + (i > 1 ? h : 0), 0)
      rgb.push(c.r, c.g, c.b)
      parts.push(part)
    }
  }
  for (const s of [-1, 1]) {
    if (fine) {
      loft(0.42, 0.31, 0.082, 0.104, 0x524436, 5, 0, 0.102 * s)
      loft(0.075, 0.38, 0.062, 0.077, 0x3f352e, 5, 3 * s, 0.11 * s)
      loft(0, 0.1, 0.093, 0.078, 0x19191c, 5, 3 * s, 0.11 * s)
      loft(0, 1, 0.074, 0.038, 0x8d3022, 5, s)
    } else {
      loft(0, 0.72, 0.066, 0.09, 0x3a302d, 3, 3 * s, 0.11 * s)
      panel(-0.058, 0, 0.116, 1, 0x8d3022, s)
    }
    panel(-0.012, -0.1, 0.024, 0.892, 0x805337, s * 2)
    panel(0, 0.437, 0.396, 0.319, s < 0 ? 0x1b1e24 : 0xf3e8d0, s * 2)
  }
  if (fine) {
    loft(0.58, 0.27, 0.249, 0.208, 0x492b29, 6)
    loft(0.73, 0.32, 0.245, 0.189, 0x373332, 7)
    loft(0.971, 0.064, 0.214, 0.201, 0x835b39, 6)
    loft(1.03, 0.388, 0.19, 0.233, 0x343336, 7)
    loft(1.4, 0.124, 0.212, 0.117, 0x782b21, 6)
    loft(1.505, 0.19, 0.098, 0.119, 0xad7352, 6)
    loft(1.681, 0.097, 0.129, 0.085, 0x211916, 6)
    loft(1.764, 0.047, 0.036, 0.029, 0x211916, 4)
  } else {
    loft(0.58, 0.901, 0.209, 0.215, 0x372b26, 4)
    loft(1.48, 0.31, 0.108, 0.101, 0x5a3b2f, 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
  const seeds = new T.InstancedBufferAttribute(new Float32Array(limit * 2), 2).setUsage(
    T.DynamicDrawUsage
  )
  geo.setAttribute('motion', seeds)
  geo.computeVertexNormals()
  const state = { value: new T.Vector2() }
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
  })
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide, depthPacking: T.RGBADepthPacking })
  const mesh = new T.InstancedMesh(geo, material, limit)
  mesh.customDepthMaterial = depth
  mesh.castShadow = mesh.receiveShadow = fine
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (const m of [material, depth])
    m.onBeforeCompile = (s) => {
      s.uniforms.action = state
      s.vertexShader =
        'attribute float part;attribute vec2 motion;uniform vec2 action;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
    vec3 transformed=position;
    if(part!=0.){
      float q=sign(part);
      float phase=motion.x + action.x*1.7 + (q>0.?2.13:0.);
      float kick=action.y;
      if(abs(part)>2.5){
        float bend=kick*(.31+.27*sin(phase-.52));
        transformed.yz=mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*(position.yz-vec2(.425,0.))+vec2(.425,0.);
        transformed.x+=q*kick*.11*(.72-position.y);
      }else{
        bool up=q*motion.y>0.;
        float theta=up?.4+.11*q:2.72;
        theta+=kick*(.31*sin(phase*.8)+(up?.43:-.62));
        float reach=.55-.06*kick*(1.+sin(phase+.74));
        vec3 hand=vec3(q*(.341+kick*(.127+.094*sin(phase*1.4))),1.405+reach*cos(theta),-reach*sin(theta));
        if(abs(part)<1.5){
          vec3 start=vec3(q*.195,1.405,0.);
          transformed=mix(start,hand,position.y)+vec3(position.x,0.,position.z);
        }else{
          float a=up?.031:3.06;
          a+=kick*(.49*sin(phase+.44)+(up?.47:-.74));
          float b=-q*(.025+.33*kick);
          transformed.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*position.xy;
          transformed.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*transformed.yz;
          transformed.z+=position.x*(-.19+.105*sin(phase+action.x*2.4));
          transformed+=hand;
        }
      }
    }
  `
        )
    }
  const matrix = new T.Matrix4(),
    center = new T.Vector3(),
    hitPoint = new T.Vector3()
  const ids = new Int32Array(limit)
  function draw(i: number, h: number, c: T.Vector3, n: T.Vector3, w: Wave) {
    if (mesh.count >= limit) return
    ids[mesh.count] = i
    seeds.setXY(mesh.count, (h & 4095) * 0.013, h < 0 ? -1 : 1)
    mesh.setMatrixAt(mesh.count++, base(i, c, n, w, matrix))
  }
  function finish(w: Wave) {
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    state.value.set(w.t, w.float)
    for (const attr of [mesh.instanceMatrix, seeds]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, mesh.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  function hit(ray: T.Raycaster) {
    let best = Infinity,
      id = -1
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      center.set(0, 1.1, 0).applyMatrix4(matrix)
      ray.ray.closestPointToPoint(center, hitPoint)
      if (hitPoint.distanceToSquared(center) > 0.34 * 0.34) continue
      const d = ray.ray.origin.distanceTo(hitPoint)
      if (d < best) {
        best = d
        id = ids[i]
      }
    }
    if (id !== -1) return { id: idOf(id), distance: best }
  }
  function dispose() {
    geo.dispose()
    material.dispose()
    depth.dispose()
    mesh.dispose()
  }
  return { mesh, draw, finish, dispose, hit }
}
