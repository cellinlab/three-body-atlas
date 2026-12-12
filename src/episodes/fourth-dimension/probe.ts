import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { probe } from './camera.ts'
import { smooth } from '../../core/time.ts'

export const reply = (t: number) => Math.max(56, Math.min(64, 64 - Math.floor((t - 33) / 0.625)))
export function skiff(scene: T.Scene, plating: T.Texture) {
  const root = new T.Group()
  scene.add(root)
  root.name = 'skiff'
  const groups = new Map<T.Material, T.BufferGeometry[]>()
  const plate = (color: number, metalness = 0.53) =>
    new T.MeshStandardMaterial({ color, metalness, roughness: 0.31 })
  const snow = plate(0xd4dadd),
    silver = plate(0x7d8285),
    carbon = plate(0x181a24),
    brass = plate(0xd98638),
    glass = plate(0x152338, 0.82),
    white = new T.MeshBasicMaterial({ color: 0xe2faff }),
    aqua = new T.MeshBasicMaterial({ color: 0x4edadf })
  for (const mat of [snow, silver, carbon]) {
    mat.map = plating
    mat.bumpMap = plating
    mat.bumpScale = 0.0034
    mat.color.multiplyScalar(1.45)
  }
  const detail = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => {
    if (!groups.has(m)) groups.set(m, [])
    groups.get(m)!.push(geo.translate(x, y, z))
  }
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
    detail(new T.BoxGeometry(w, h, d), m, x, y, z)
  const c = (m: T.Material, x: number, y: number, z: number, r: number, l: number, r2 = r) =>
    detail(new T.CylinderGeometry(r, r2, l, 32).rotateX(Math.PI / 2), m, x, y, z)
  const cap = (m: T.Material, x: number, y: number, z: number, a: number, b: number, d: number) =>
    detail(new T.SphereGeometry(1, 32, 16).scale(a, b, d), m, x, y, z)
  c(carbon, 0, 0, 0.23, 0.484, 1.87, 0.572)
  c(snow, 0, 0, 0.17, 0.54, 1.48, 0.585)
  cap(silver, 0, 0, -0.54, 0.575, 0.565, 0.95)
  cap(glass, 0, 0.116, -0.669, 0.565, 0.494, 0.856)
  const visor = new T.Mesh(
    new T.SphereGeometry(1, 64, 38).scale(0.567, 0.496, 0.858),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 n,look,loc;void main(){
       n=normal;loc=position;look=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec3 n,look,loc;
    void main(){
      vec3 k=normalize(n);vec3 r=reflect(-normalize(look),k);
      float rim=pow(1.-max(0.,dot(k,normalize(look))),2.);
      float glow=pow(max(0.,dot(normalize(vec3(.59,.45,-.65)),r)),8.);
      float light=exp(-abs(r.y+.2)*14.)+exp(-abs(r.y-.5)*29.);
      vec3 c=mix(vec3(.012,.068,.111),vec3(.13,.48,.59),rim);
      c+=light*vec3(.08,.177,.23)+glow*vec3(.74,.561,.3);
      c+=vec3(.16,.56,.84)*pow(max(0.,dot(r,normalize(vec3(-.5,.38,-.88)))),72.);
      c+=vec3(.066,.29,.32)*exp(-abs(loc.y-.065)*18.)*smoothstep(.07,.085,fract(loc.x*26.));
      gl_FragColor=vec4(c,1.);
    }`,
    })
  )
  visor.position.set(0, 0.116, -0.669)
  root.add(visor)
  for (const angle of [-1.12, -0.51, 0.51, 1.12]) {
    const path = []
    for (let i = 0; i <= 30; i++) {
      const a = i * 0.062
      path.push(
        new T.Vector3(
          0.575 * Math.sin(a) * Math.sin(angle),
          0.116 + 0.5 * Math.cos(a),
          -0.669 - 0.866 * Math.sin(a) * Math.cos(angle)
        )
      )
    }
    detail(new T.TubeGeometry(new T.CatmullRomCurve3(path), 32, 0.012, 8), silver, 0, 0, 0)
  }
  for (const z of [0.966, 1.005, 1.06, 0.801, 0.714, -0.422]) {
    const r = z < 0.95 ? 0.576 - 0.03 * z : 0.471 - 0.24 * (z - 0.97)
    c(carbon, 0, 0, z, r, 0.018)
    c(silver, 0, 0, z + 0.023, r + 0.005, 0.019)
  }
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18
    c(silver, 0.498 * Math.sin(a), 0.498 * Math.cos(a), 0.935, 0.017, 0.043)
  }
  c(carbon, 0, 0, 1.19, 0.244, 0.083)
  c(silver, 0, 0, 1.237, 0.19, 0.027)
  c(glass, 0, 0, 1.254, 0.14, 0.022)
  c(aqua, 0, 0, 1.265, 0.038, 0.014)
  c(brass, 0, 0, -0.495, 0.602, 0.074)
  c(carbon, 0, 0, -0.588, 0.59, 0.108)
  c(silver, 0, 0, 1.01, 0.386, 0.326, 0.491)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    box(silver, 0.55 * Math.sin(a), 0.55 * Math.cos(a), 0.17, 0.066, 0.071, 1.37)
    box(brass, 0.516 * Math.sin(a), 0.516 * Math.cos(a), 0.86, 0.08, 0.08, 0.132)
    c(carbon, 0.33 * Math.sin(a), 0.33 * Math.cos(a), 1.19, 0.038, 0.14)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const r = 0.19 - i * 0.003
      c(silver, s * 0.79, -0.051, 1.197 - i * 0.041, r, 0.014)
      c(carbon, s * 0.79, -0.051, 0.511 - i * 0.063, 0.168 - i * 0.003, 0.01)
    }
    for (let i = 0; i < 14; i++)
      box(i % 4 === 0 ? aqua : carbon, s * 0.505, 0.273, -0.389 + i * 0.063, 0.036, 0.012, 0.03)
    for (let i = 0; i < 5; i++) box(brass, s * 0.565, -0.129, 0.146 + i * 0.054, 0.038, 0.031, 0.011)
    const glow = new T.Mesh(
      new T.PlaneGeometry(1.38, 1.38),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 q;void main(){float l=length(q);gl_FragColor=vec4(.22,.81,1.,1.3*exp(-11.*l)+.42*exp(-180.*abs(q.y)-abs(q.x)*6.));}',
      })
    )
    glow.position.set(s * 0.79, -0.051, 1.289)
    root.add(glow)
    box(carbon, s * 0.62, -0.07, 0.233, 0.6, 0.19, 0.84)
    c(carbon, s * 0.79, -0.051, 0.425, 0.182, 1.43, 0.138)
    c(snow, s * 0.79, -0.051, 0.079, 0.167, 1.08, 0.127)
    c(brass, s * 0.79, -0.051, 0.699, 0.181, 0.185)
    c(silver, s * 0.79, -0.051, 1.06, 0.198, 0.31, 0.149)
    c(carbon, s * 0.79, -0.051, 1.211, 0.158, 0.07)
    c(aqua, s * 0.79, -0.051, 1.25, 0.131, 0.02)
    c(white, s * 0.79, -0.051, 1.263, 0.112, 0.02)
    box(silver, s * 0.882, 0.02, 0.25, 0.21, 0.016, 0.58)
    for (let i = 0; i < 9; i++) box(carbon, s * 0.803, 0.107, 0.07 + i * 0.05, 0.096, 0.021, 0.025)
    for (let i = 0; i < 4; i++) cap(aqua, s * 0.577, 0.071, -0.38 + 0.185 * i, 0.023, 0.036, 0.058)
    box(brass, s * 0.32, -0.506, -0.4, 0.08, 0.108, 0.39)
    cap(white, s * 0.489, -0.201, -0.865, 0.041, 0.033, 0.077)
  }
  // Flush glass housing and rows of individually driven phosphor cells.
  box(carbon, 0, 0.55, 0.36, 0.64, 0.144, 0.705)
  box(silver, 0, 0.617, 0.36, 0.61, 0.034, 0.64)
  box(carbon, 0, 0.633, 0.36, 0.59, 0.023, 0.602)
  box(glass, 0, 0.643, 0.36, 0.467, 0.009, 0.467)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      box(i === 0 ? brass : silver, s * 0.264, 0.647, 0.146 + i * 0.048, 0.025, 0.005, 0.011)
    for (let i = 0; i < 12; i++)
      box(i % 3 === 0 ? aqua : carbon, -0.211 + 0.038 * i, 0.646, 0.36 + s * 0.265, 0.027, 0.003, 0.012)
  }
  for (const [mat, geos] of groups) {
    root.add(new T.Mesh(mergeGeometries(geos), mat))
    for (const g of geos) g.dispose()
  }
  const screen = new T.InstancedMesh(
    new T.CylinderGeometry(0.017, 0.017, 0.009, 18),
    new T.MeshBasicMaterial(),
    64
  )
  screen.name = 'receiver'
  const m = new T.Matrix4()
  for (let i = 0; i < 64; i++)
    screen.setMatrixAt(
      i,
      m.makeTranslation(((i % 8) - 3.5) * 0.051, 0.651, 0.36 + ((i >> 3) - 3.5) * 0.051)
    )
  root.add(screen)
  const five = ['111', '100', '111', '001', '111']
  const six = ['111', '100', '111', '101', '111']
  const on = new T.Color(0x89fffc),
    yellow = new T.Color(0xffbc63),
    off = new T.Color(0x14223a)
  const engine = new T.PointLight(0x4be8ff, 0.35, 1.5)
  engine.position.z = 1.7
  root.add(engine)
  const wash = new T.Mesh(
    new T.PlaneGeometry(0.52, 0.52),
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 q; void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 q; void main(){float d=length(q);gl_FragColor=vec4(.07,.87,1.,.12*(1.-smoothstep(.1,.5,d)));}',
    })
  )
  wash.name = 'receiver'
  wash.rotation.x = -Math.PI / 2
  wash.position.set(0, 0.657, 0.36)
  root.add(wash)
  return {
    root,
    update(t: number) {
      root.position.copy(probe(t))
      const dots = reply(t)
      for (let i = 0; i < 64; i++) {
        const x = i % 8,
          y = (i >> 3) - 1
        const bit = (x > 3 ? six : five)[y]?.[x % 4] === '1'
        const cell = t >= 38 ? (bit ? yellow : off) : t >= 33 && i < dots ? on : off
        screen.setColorAt(i, cell)
      }
      screen.instanceColor!.needsUpdate = true
      wash.visible = t >= 33
      engine.intensity = 0.3 + 0.26 * smooth(21, 26, t)
    },
  }
}
