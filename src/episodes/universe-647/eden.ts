import * as T from 'three'
import { smooth, randomSource } from '../../core/time.ts'
import { v, ball, box, solid, lit, place, batch, mesh, flare } from './craft.ts'

const glassVertex = `
 varying vec3 N,P;
 void main(){
   N=mat3(modelMatrix)*normal;
   P=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
const glassFrag = `
 varying vec3 N,P;
 uniform vec3 sun,tint;
 uniform float air;
 void main(){
   vec3 n=normalize(N),eye=normalize(cameraPosition-P),lit=normalize(sun-P);
   float mu=abs(dot(n,eye));
   vec3 ref=reflect(-eye,n);
   vec3 refr=refract(-eye,n,.753);
   float glint=max(0.,dot(ref,lit)),focus=max(0.,dot(refr,lit));
   float fresnel=pow(1.-mu,2.65);
   float back=pow(max(0.,dot(ref,-lit)),90.);
   vec3 c=tint*(.5+.35*ref.y)*(.3+.4*fresnel)+vec3(1.,.74,.38)*(.6*pow(glint,7.)+.35*pow(focus,15.)+.6*back);
   c+=vec3(1.,.91,.75)*(3.*pow(glint,420.)+.68*pow(glint,73.));
   c+=tint*pow(max(0.,dot(ref,normalize(vec3(-1.,1.,.4)))),33.);
   c+=pow(1.-mu,9.)*.55;
   c=mix(c,c*.45+vec3(.51,.68,.86)*(.6+ref.y*.42),air);
   gl_FragColor=vec4(c,.09+.81*fresnel+.8*pow(glint,21.)+.35*back+.19*air);
 }`
const lamp = v(-0.28, 0.617, -0.35)
function crystal(tint: T.Vector3, air = false) {
  return new T.ShaderMaterial({
    uniforms: {
      sun: { value: air ? v(-11, 14, -32) : lamp },
      tint: { value: tint },
      air: { value: air ? 1 : 0 },
    },
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    vertexShader: glassVertex,
    fragmentShader: glassFrag,
  })
}

export function gatePosition() {
  return v(0, 3.4, -1)
}
export function transfer(scene: T.Scene) {
  const g = place(scene, new T.Group())
  const gate = place(g, new T.Group(), gatePosition())
  const white = lit(0xfffeec)
  for (const sign of [-1, 1]) {
    box(gate, white, v(sign * 2.3), 0.035, 6.8, 0.035)
    box(gate, white, v(0, sign * 3.4), 4.6, 0.035, 0.035)
    for (const other of [-1, 1]) flare(gate, v(sign * 2.3, other * 3.4), 3.2, 0xfff3cd)
  }
  const plane = box(
    gate,
    new T.MeshBasicMaterial({ color: 0x081423, transparent: true, opacity: 0.63 }),
    v(),
    4.6,
    6.8,
    0.01
  )
  const rand = randomSource(288)
  const water = crystal(v(0.35, 0.74, 0.97), true)
  const drops = Array.from({ length: 98 }, () => {
    const r = rand(),
      angle = rand() * 6.283,
      depth = rand()
    const m = ball(g, water, v(), 0.04 + 0.93 * r * r * r, 28)
    return { r, angle, depth, m }
  })
  const N = 43000
  const data = new Float32Array(N * 3)
  for (let i = 0; i < data.length; i++) data[i] = rand()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { t: { value: 0 }, px: { value: 760 } },
    vertexShader: `
 uniform float t, px;
 varying float glow;
 void main(){
 float f=fract(position.y-t*.17);
 float a=f*8.+t*1.4+floor(position.x*4.)*1.5708+position.x*.83;
 float r=f*(10.+11.*position.z)+.21;
 vec3 p=vec3(cos(a)*r,sin(a)*r*.74,f*f*13.+f*position.z*5.);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(px*(.05+.13*position.z)/max(1.,-mv.z),1.,94.);
 glow=smoothstep(38.,42.,t)*(1.-smoothstep(44.,47.2,t))*(1.-smoothstep(.81,1.,f));
 }`,
    fragmentShader: `
 varying float glow;
 void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(.73,.89,1.,.24*glow*(1.-smoothstep(0.,.5,r)));
 }`,
  })
  const cloud = place(g, new T.Points(geo, mat), gatePosition())
  cloud.frustumCulled = false
  return {
    gate,
    update(t: number, h: number) {
      g.visible = t >= 34 && t < 48
      if (!g.visible) return
      mat.uniforms.t.value = t
      mat.uniforms.px.value = h
      ;(plane.material as T.MeshBasicMaterial).opacity = 0.22 + smooth(40, 44, t) * 0.67
      gate.scale.x = 1 - smooth(46.5, 48, t)
      for (const { r, angle, depth, m } of drops) {
        const a = smooth(38 + depth * 3, 42 + depth * 3.9, t)
        const phase = angle + t * 0.061 + 7 * a
        const radius = (1 - a) * (0.8 + depth * 12)
        m.position
          .copy(gatePosition())
          .add(v(Math.cos(phase) * radius, Math.sin(phase) * radius * 0.78, (1 - a) * (12 * r + 2)))
        m.scale.setScalar(1 - a)
        m.visible = a < 0.998
      }
    },
  }
}
export const fishPosition = (t: number) => {
  const jump = smooth(59.6, 62.7, t)
  return v(
    -0.404 + 0.8 * jump + 0.08 * Math.sin(t * 1.22),
    0.005 + Math.sin(t * 2.14) * 0.034 + 0.18 * Math.sin(jump * 3.14159),
    0.082 + 0.09 * Math.sin(t * 1.23)
  )
}
export const dewPosition = (t: number) => {
  const a = smooth(65, 72, t)
  return v(0.04 - 0.064 * a, -0.295 + 0.204 * a, 0.36 - 0.047 * a)
}
function koi(g: T.Group) {
  const group = place(g, new T.Group())
  const metal = new T.MeshStandardMaterial({ color: 0xff5a0a, roughness: 0.37, emissive: 0x572005 })
  const E = lit(0x161219),
    pearl = solid(0xffe8ab, 0.2)
  const trans = new T.MeshStandardMaterial({
    color: 0xff9b49,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.82,
    emissive: 0x471103,
  })
  const body = new T.SphereGeometry(1, 48, 28)
  const attr = body.attributes.position
  const c = []
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i)
    attr.setXYZ(i, 0.088 * x, 0.04 * y * (1 + 0.4 * x), 0.028 * z * (1 + 0.37 * x))
    const m = 0.71 + 0.16 * Math.sin((x + 0.048 * Math.sin(y * 17)) * 64) + 0.14 * y
    c.push(m, m, m)
  }
  body.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  body.computeVertexNormals()
  metal.vertexColors = true
  mesh(group, body, metal)
  for (const sign of [-1, 1]) {
    ball(group, pearl, v(0.054, 0.013, 0.021 * sign), 0.0078, 16)
    ball(group, E, v(0.056, 0.013, 0.0253 * sign), 0.0052, 14)
    ball(group, lit(0xffffff), v(0.057, 0.015, 0.0302 * sign), 0.0011, 10)
    ball(group, trans, v(-0.01, -0.013, 0.027 * sign), 1, 20).scale.set(0.027, 0.002, 0.015)
  }
  const wing = place(group, new T.Group(), v(-0.067, 0, 0))
  for (const sign of [-1, 1]) {
    const f = ball(wing, trans, v(-0.027, 0.014 * sign, 0), 1, 24)
    f.rotation.z = -0.55 * sign
    f.scale.set(0.047, 0.014, 0.002)
  }
  const fin = ball(group, trans, v(-0.012, 0.032, 0), 1, 24)
  fin.scale.set(0.04, 0.017, 0.002)
  fin.rotation.z = -0.18
  return {
    group,
    update(t: number) {
      group.position.copy(fishPosition(t))
      const tangent = fishPosition(t + 0.02)
        .sub(fishPosition(t - 0.02))
        .normalize()
      group.rotation.order = 'YXZ'
      group.rotation.y = Math.atan2(-tangent.z, tangent.x)
      group.rotation.z = Math.asin(tangent.y)
      wing.rotation.y = Math.sin(t * 14) * 0.68
    },
  }
}
function grass(g: T.Group) {
  const rand = randomSource(982)
  const strands = new T.BufferGeometry()
  const p: number[] = [],
    c: number[] = []
  function leaf(origin: T.Vector3, peak: T.Vector3, w: number, shade: T.Color, bend: T.Vector3) {
    const dir = peak.clone().sub(origin)
    const side = v(dir.y, -dir.x, 0.34 * Math.cos(origin.x * 78))
      .normalize()
      .multiplyScalar(w)
    const l = (u: number, j: number) => {
      const point = origin
        .clone()
        .addScaledVector(dir, u)
        .addScaledVector(side, j * (1 - u * u))
        .addScaledVector(bend, 4 * u * (1 - u))
      p.push(...point.toArray())
      const m = (0.24 + 0.8 * u) * (j < 0 ? 0.65 : 1)
      c.push(shade.r * m, shade.g * m, shade.b * m)
    }
    for (let k = 0; k < 9; k++) {
      const a = k / 9,
        b = (k + 1) / 9
      l(a, -1)
      l(a, 1)
      l(b, 1)
      l(a, -1)
      l(b, 1)
      l(b, -1)
    }
  }
  for (let i = 0; i < 930; i++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand())
    const o = v(0.04 + 0.43 * r * Math.cos(a), -0.54 - 0.062 * r, 0.23 + 0.28 * r * Math.sin(a))
    const end = o
      .clone()
      .add(v(0.08 * rand() - 0.04, 0.023 + rand() ** 2 * 0.16, 0.05 * rand() - 0.025))
    leaf(
      o,
      end,
      0.003 + rand() * 0.009,
      new T.Color(0x91ce42).multiplyScalar(0.34 + 1.23 * rand()),
      v(0.04 * rand() - 0.02, 0.04 * rand(), -0.024)
    )
  }
  leaf(
    v(-0.072, -0.58, 0.35),
    dewPosition(65).add(v(0, -0.019)),
    0.024,
    new T.Color(0xa3e444),
    v(-0.048, 0.073, 0.022)
  )
  for (const side of [-1, 1])
    for (let i = 0; i < 64; i++) {
      const a = rand() * 6.28
      const o = v(0.4 * side + 0.094 * Math.cos(a), -0.19, 0.09 * Math.sin(a))
      leaf(
        o,
        o.clone().add(v(0.075 * Math.sin(a), 0.046 + rand() * 0.24, 0.07 * Math.cos(a))),
        0.009,
        new T.Color(0x30d495),
        v(0.043 * rand(), -0.04, 0.025)
      )
    }
  strands.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  strands.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  strands.computeVertexNormals()
  mesh(g, strands, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
}
export function eden(scene: T.Scene) {
  const g = place(scene, new T.Group())
  const shell = ball(g, crystal(v(0.28, 0.6, 0.8)), v(), 1, 120)
  shell.renderOrder = 4
  const bright = place(g, new T.PointLight(0xffe4a6, 3.3, 3, 2), lamp)
  ball(g, lit(0xfff4c2), lamp, 0.093, 48)
  flare(g, lamp.clone().add(v(0, 0, 0.083)), 1.5, 0xffc26e)
  const water = crystal(v(0.08, 0.72, 0.96))
  for (const side of [-1, 1]) {
    const p = v(side * 0.4, 0, 0)
    ball(g, water, p, 0.296, 80)
    ball(g, water, p.clone().add(v(0.118, 0.31, 0.081)), 0.083, 36)
    ball(g, water, p.clone().add(v(-0.11, 0.335, 0.14)), 0.032, 36)
  }
  grass(g)
  const rand = randomSource(663)
  const bed = batch(g, new T.IcosahedronGeometry(1, 1), solid(0xffffff), 460)
  for (let k = 0; k < 460; k++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand())
    const s = 0.03 + 0.076 * rand()
    bed.put(
      v(0.038 + 0.46 * r * Math.cos(a), -0.626 - 0.069 * rand(), 0.21 + 0.3 * r * Math.sin(a)),
      v(s, s, s),
      new T.Color(0x775336).multiplyScalar(0.45 + 0.82 * rand())
    )
  }
  const fish = koi(g)
  const dew = ball(g, crystal(v(0.53, 0.88, 1.03)), dewPosition(65), 0.027, 64)
  dew.renderOrder = 5
  const pin = ball(g, lit(0xffefae), v(), 0.0028, 24)
  const glow = flare(g, v(), 0.121, 0xffeb9d)
  const ark = place(g, new T.Group(), v(-1.7, 0.36, 0.18))
  const shellMat = solid(0x717885, 0.56, 0.27)
  box(ark, shellMat, v(), 0.67, 0.37, 0.498)
  for (const j of [-1, 1]) {
    box(ark, solid(0x151a20), v(0.253 * j), 0.053, 0.39, 0.52)
    box(ark, lit(0xfeba6f), v(0.252 * j, 0, 0.265), 0.015, 0.063, 0.012)
  }
  const dust = batch(g, new T.IcosahedronGeometry(1), lit(0xffda94), 730)
  for (let i = 0; i < 730; i++) {
    const o = v(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .normalize()
      .multiplyScalar(rand() * 0.84)
    dust.put(
      o,
      v(1, 1, 1).multiplyScalar(0.00039 + 0.00121 * rand()),
      new T.Color().setScalar(0.12 + rand() * 0.82)
    )
  }
  return {
    g,
    shell,
    fish: fish.group,
    dew,
    update(t: number, camera: T.PerspectiveCamera) {
      g.visible = t >= 48
      if (!g.visible) return
      fish.update(t)
      const a = smooth(48, 57, t)
      ark.position.set(-1.28 - 1.51 * a, 0.34 + 0.45 * a, 0.08 - 0.71 * a)
      ark.rotation.set(0.38, 0.36 + t * 0.053, -0.47)
      dust.m.rotation.y = 0.033 * t
      dew.position.copy(dewPosition(t))
      const d = camera.position
        .clone()
        .sub(dew.position)
        .normalize()
        .add(lamp.clone().sub(dew.position).normalize())
        .normalize()
      pin.position.copy(dew.position).addScaledVector(d, 0.0266)
      glow.position.copy(pin.position)
      bright.intensity = 3.1 + 0.2 * Math.cos(t * 1.28)
    },
  }
}
