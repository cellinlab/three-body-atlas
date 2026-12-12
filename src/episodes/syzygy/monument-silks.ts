import * as T from 'three'
import { Works, tau } from '../human-computer/architecture-mesh.ts'
import { air } from './physics.ts'

// Shafts, rigging, and irregular tiers of gold bindings at the hoist edge.
export function staff() {
  const b = new Works()
  b.box(0, 0.19, 0, 1, 0.38, 1, 0x615449, 1, 0.119)
  b.box(0, 0.413, 0, 0.92, 0.11, 0.92, 0xc3a16a)
  b.rod([0, 0.43, 0], [0, 0.98, 0], 0.346, 0x372b23, 8, 0.24)
  b.rod([0, 0.96, 0], [0, 13.32, 0], 0.202, 0x9e3421, 12, 0.084)
  for (const h of [0.89, 1.36, 2.19, 4.89, 8.34, 9.22, 12.36, 13.05]) {
    const r = h < 1 ? 0.33 : 0.243 - 0.0092 * h
    b.rod([0, h, 0], [0, h + 0.21, 0], r, 0x312421, 10)
    b.rod([0, h + 0.07, 0], [0, h + 0.133, 0], r + 0.009, 0xd69244, 10)
  }
  b.rod([0, 13.26, 0], [0, 13.43, 0], 0.198, 0xbf8138, 10, 0.125)
  b.rod([0, 13.43, 0], [0, 13.59, 0], 0.13, 0xefbc62, 8, 0.21)
  b.rod([0, 13.59, 0], [0, 14.12, 0], 0.21, 0xb17f3e, 8, 0.012)
  for (const sign of [-1, 1]) {
    b.rod([0, 7.43, 0], [sign * 1.04, 0.17, 0.35 * sign], 0.018, 0x604631, 5)
    b.box(sign * 1.04, 0.11, 0.35 * sign, 0.36, 0.23, 0.37, 0x726352)
  }
  return b.geometry()
}

function brocade() {
  const W = 768,
    H = 384
  const px = new Uint8Array(W * H * 4)
  const red = [166, 25, 14],
    gold = [224, 162, 71],
    ink = [44, 24, 19]
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = 2 * (i / W - 0.326),
        y = j / H - 0.5
      const r = Math.hypot(x, y),
        a = Math.atan2(y, x)
      const d = Math.min(i, j, H - j) / H
      let c = d < 0.045 || (r < 0.344 && r > 0.219) ? ink : red
      const feather = (Math.cos(a * 12 + 1.6 * Math.sin(29 * r)) * 0.5 + 0.5) ** 2
      const rays = r > 0.188 && r < 0.206 + 0.088 * feather
      const key = Math.max(
        Math.abs(Math.sin(i * 0.095)),
        Math.abs(0.6 * Math.cos(i * 0.115) + Math.sin(j * 0.12))
      )
      const fret = Math.abs(d - 0.069) < 0.019 && key > 0.62
      const sun = r < 0.119 || rays || Math.abs(r - 0.169) < 0.011 || Math.abs(r - 0.315) < 0.011
      if (sun || fret || Math.abs(d - 0.03) < 0.007 || Math.abs(d - 0.11) < 0.004) c = gold
      const p = (j * W + i) * 4
      const f = 0.91 + 0.051 * Math.cos((tau * j) / 3.4) + 0.067 * Math.cos((tau * i) / 4.01)
      for (let k = 0; k < 3; k++) px[p + k] = c[k] * f
      px[p + 3] = 255
    }
  const map = new T.DataTexture(px, W, H)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.anisotropy = 4
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function silk() {
  const pos: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  for (const [top, len, depth] of [
    [12.59, 6.8, 3.62],
    [12.995, 10.55, 0.24],
    [8.69, 7.75, 0.161],
  ]) {
    const w = 60,
      h = depth > 1 ? 24 : 3
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const k = pos.length / 3,
          u = i / w,
          v = j / h
        const split = Math.max(0, (u - 0.62) / 0.38) ** 1.64
        const notch = depth > 1 ? split * (0.92 - 0.92 * Math.cos(v * 2 * tau)) : 0
        const d = len * u - notch
        pos.push(0.098 + d, top - depth * v, 0)
        uv.push(u, depth > 1 ? v : 0.038 + 0.051 * v)
        if (i < w && j < h) indices.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2)
      }
  }
  const fabric = new T.BufferGeometry()
  fabric.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  fabric.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  fabric.setIndex(indices)
  fabric.computeVertexNormals()
  const map = brocade()
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    map,
    emissiveMap: map,
    emissive: new T.Color(0.29, 0.082, 0.046),
    flatShading: true,
    roughness: 0.87,
  })
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide, depthPacking: T.RGBADepthPacking })
  const flutter = { value: 0 },
    breeze = { value: 1 }
  for (const m of [material, depth])
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { flutter, breeze })
      shader.vertexShader =
        'uniform float flutter;uniform float breeze;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
      vec3 transformed=position;
      float seed=float(gl_InstanceID)*1.73;
      float x=position.x-.098;
      float k=x*.123;
      float a=1.733*x-.79*position.y-flutter*4.86+seed;
      float b=1.06*x+.27*position.y-flutter*2.61;
      float z=.52*x+k*(.77*sin(b)+.257*sin(a)+.122*sin(a*1.63+.43*position.y));
      transformed.x=.098+x*.73+k*(.18*cos(b)+.09*cos(a));
      transformed.y+=k*(.51*sin(b-.58)+.217*cos(a*.85))+k*k*mix(.7,-1.11,breeze);
      transformed.z=z;
    `
        )
    }
  return {
    fabric,
    material,
    depth,
    update(t: number) {
      const u = Math.max(0, Math.min(1, (t - 25) / 23))
      flutter.value = t - 0.66 * (23 * (u ** 3 - 0.5 * u ** 4) + Math.max(0, t - 48))
      breeze.value = air(t)
    },
    dispose() {
      map.dispose()
      depth.dispose()
    },
  }
}
