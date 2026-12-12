import * as T from 'three'
import { Works } from './architecture-mesh.ts'

const gold = 0xdb9746,
  ink = 0x24232b
const pi = Math.PI

// One woven sun seal with two fabric dyes. Warm worn edges catch side light.
function weave() {
  const w = 512,
    h = 512
  const pixels = new Uint8Array(w * h * 4)
  let seed = 2134
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w,
        v = (j % (h / 2)) / (h / 2),
        dark = j >= h / 2
      const x = (u - 0.354) * 1.71,
        y = v - 0.5
      const a = Math.atan2(y, x)
      const r = Math.hypot(x, y)
      const edge = Math.min(v, 1 - v, u * 1.71)
      const band = Math.abs(edge - 0.079)
      const braid =
        band < 0.028 && Math.cos((u * 44 + v * 25) * pi + 2.2 * Math.sign(0.079 - edge)) > 0.17
      const ray = r < 0.246 + 0.098 * Math.pow(0.5 + 0.5 * Math.cos(12 * a), 2)
      const emblem =
        r < 0.125 || (r > 0.159 && r < 0.183) || (r > 0.213 && ray) || (r > 0.356 && r < 0.365)
      const gold = emblem || braid || Math.abs(band - 0.037) < 0.004
      const panel = edge < 0.036 || edge > 0.122
      const color = gold ? [208, 147, 79] : dark === panel ? [29, 23, 27] : [134, 29, 21]
      const f =
        0.85 +
        0.075 * Math.cos((2 * pi * i) / 3) +
        0.08 * Math.cos((2 * pi * j) / 3) +
        0.24 * ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
      const idx = 4 * (j * w + i)
      for (let k = 0; k < 3; k++) pixels[idx + k] = Math.min(255, color[k] * f)
      pixels[idx + 3] = 255
    }
  const cloth = new T.DataTexture(pixels, w, h)
  cloth.colorSpace = T.SRGBColorSpace
  cloth.generateMipmaps = true
  cloth.minFilter = T.LinearMipmapLinearFilter
  cloth.magFilter = T.LinearFilter
  cloth.anisotropy = 4
  cloth.needsUpdate = true
  return cloth
}

const wave = `
uniform float breeze;
attribute vec3 sail;
vec3 flutter(vec3 p){
  float s=sail.x;
  float t=sail.y;
  float phase=sail.z;
  float gust=.72+.20*sin(breeze*1.7+phase*.1);
  float k=3.24*p.x+.74*t-4.84*breeze+phase;
  float l=1.27*p.x-.91*t-2.33*breeze+phase;
  p.z+=s*gust*(.134*sin(k)+.352*sin(l)+.046*sin(k*2.16+1.9*t));
  p.x-=s*gust*(.234-.063*sin(k)+.11*sin(l));
  p.y+=s*(.121*sin(k-.72)+.145*sin(l+1.32*t))-.487*s*s;
  return p;
}
`
export function standards(b: Works, orn: Works) {
  const pts: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    waving: number[] = []
  const rod = (x: number, z: number, y: number, h: number, hero: boolean) => {
    const top = y + h
    b.box(x, y + 0.21, z, 0.79, 0.428, 0.79, 0x615853, 1, 0.115)
    b.rod([x, y + 0.255, z], [x, top, z], 0.159, 0x542524, hero ? 12 : 6, 0.077)
    for (const k of [0.48, 1.39, h - 4.413, h - 0.47]) {
      const r = 0.17 - (0.072 * k) / h
      orn.rod([x, y + k, z], [x, y + k + 0.127, z], r, gold, 8)
    }
    orn.rod([x, top - 0.27, z], [x, top - 0.12, z], 0.156, ink, 8)
    orn.rod([x, top - 0.12, z], [x, top + 0.26, z], 0.112, gold, 8, 0.036)
    for (const s of [-1, 1]) {
      // Guy cords remain on the pedestal side of the processional lane.
      b.rod(
        [x, top - 4.32, z],
        [x + s * 0.35, y + 0.3, z + 1.386 * s],
        0.014,
        0x6d4b33,
        4,
        0.014,
        false
      )
      b.box(x + s * 0.35, y + 0.157, z + 1.386 * s, 0.214, 0.313, 0.209, 0x595554)
    }
  }
  const flag = (
    x: number,
    z: number,
    top: number,
    width: number,
    height: number,
    black: boolean,
    hero: boolean
  ) => {
    const cols = hero ? 44 : 21,
      rows = hero ? 20 : 8
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const index = pts.length / 3
        const s = i / cols,
          v = j / rows
        const split = Math.max(0, s - 0.71) / 0.29
        const notch = split * (0.66 - 0.66 * Math.cos(4 * pi * v)) * 0.4
        const u = width * s - notch
        pts.push(x + 0.061 + 0.94 * u, top - v * height, z - u * 0.22)
        waving.push(s, v, z * 0.324 + x * 0.52)
        uv.push(s, 0.004 + v * 0.492 + (black ? 0.5 : 0))
        if (i < cols && j < rows)
          indices.push(
            index,
            index + cols + 1,
            index + 1,
            index + 1,
            index + cols + 1,
            index + cols + 2
          )
      }
    }
  }
  for (const s of [-1, 1]) {
    rod(9 * s, -8.4, 13, 11.3, true)
    flag(9 * s, -8.4, 23.83, 6.05, 3.63, s < 0, true)
    flag(9 * s, -8.4, 24.17, 6.578, 0.234, s > 0, true)
    for (let i = -9; i <= 9; i++) {
      const z = i * 55,
        x = s * 39.5,
        h = i % 3 === 0 ? 11.2 : 8.9
      rod(x, z, 0, h, false)
      flag(x, z, h - 0.468, i % 3 ? 4.21 : 5.69, i % 3 ? 2.5 : 3.326, (i + s) % 4 === 0, false)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geometry.setAttribute('sail', new T.Float32BufferAttribute(waving, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const cloth = weave()
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    map: cloth,
    roughness: 0.89,
    flatShading: true,
    emissiveMap: cloth,
    emissive: new T.Color(0.127, 0.088, 0.054),
  })
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide, depthPacking: T.RGBADepthPacking })
  const wind = { value: 0 }
  for (const mat of [material, depth]) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = wind
      shader.vertexShader =
        wave +
        shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=flutter(position);')
    }
  }
  const banners = new T.Mesh(geometry, material)
  banners.castShadow = true
  banners.receiveShadow = true
  banners.customDepthMaterial = depth
  return {
    banners,
    update: (t: number) => {
      wind.value = t
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      depth.dispose()
      cloth.dispose()
    },
  }
}
