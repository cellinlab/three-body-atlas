import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
import { v, batch, mesh, place, box, flare, lit, solid, noise } from '../universe-647/craft.ts'

const branch = `
 uniform float t, night;
 varying vec3 base, N, P;
 varying vec2 st;
 void main(){
  vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
  p.x+=.025*p.y*sin(p.z*.19+.64*t-.18*p.y);
  p.z+=.016*p.y*sin(p.x*.27+.48*t);
  N=normalize(mat3(instanceMatrix)*normal);
  P=p.xyz;
  base=instanceColor;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
const leaf = `
 varying vec3 N,base,P;
 varying vec2 st;
 uniform float t,night;
 ${noise}
 void main(){
   vec3 sun=normalize(vec3(-.33,.43,-1.));
   float d=length(P-cameraPosition);
   vec3 view=normalize(cameraPosition-P);
   float back=dot(view,-sun);
   float stripe=fbm(st*vec2(16.,3.));
   float diffuse=abs(dot(normalize(N),sun))*.73+.32;
   vec3 c=base*(.34+stripe*1.26)*diffuse;
   #ifdef BLADE
   float x=abs(st.x-.5);
   float vein=pow(max(0.,cos((st.y-x*.156)*176.)),17.);
   float glow=pow(1.-abs(dot(normalize(N),view)),2.);
   float edge=smoothstep(.457,.50,x)+.38*vein+.7*(1.-smoothstep(0.,.014,x));
   c+=vec3(.65,.29,.18)*edge*(1.-smoothstep(7.,19.,d));
   c+=vec3(.71,.28,.13)*(glow+.25)*pow(max(0.,back),5.);
   c*=.61+st.y*.6;
   #endif
   c=mix(c,c*vec3(.17,.19,.51),night);
   float extinction=(1.-exp(-.021*d))*.87;
   c*=.86;
   vec3 haze=mix(vec3(.74,.42,.48)+.38*pow(max(0.,back),7.),vec3(.11,.096,.23),night);
   haze+=vec3(.84,.44,.15)*(1.-night)*pow(max(0.,back),9.);
   gl_FragColor=vec4(mix(c,haze,extinction),1.);
 }`
function blade() {
  const geo = new T.PlaneGeometry(1, 1, 4, 9)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      u = p.getY(i) + 0.5
    p.setXYZ(
      i,
      x * Math.pow(Math.max(0.002, Math.sin(Math.PI * u)), 0.61),
      0.32 * Math.sin(u * 3.64) + 0.095 * Math.abs(x) + 0.028 * Math.cos(u * 22) * x,
      u
    )
  }
  geo.computeVertexNormals()
  return geo
}
function woods(root: T.Group, t: T.IUniform, night: T.IUniform) {
  const random = randomSource(18903729)
  const bark = new T.ShaderMaterial({
    uniforms: { t, night },
    vertexShader: branch,
    fragmentShader: leaf,
    side: T.DoubleSide,
  })
  const skin = new T.ShaderMaterial({
    uniforms: { t, night },
    vertexShader: branch,
    fragmentShader: leaf,
    side: T.DoubleSide,
    defines: { BLADE: 1 },
  })
  const trunks = batch(root, new T.CylinderGeometry(0.34, 1, 1, 9, 4), bark, 4500)
  const crowns = batch(root, blade(), skin, 13600)
  const plants = batch(root, blade(), skin, 5900)
  const trunk = new T.Color(0x9b6385)
  const sprout = (x: number, z: number, h: number, r: number) => {
    const angle = random() * 6
    trunks.put(v(x, 0.5 * h, z), v(0.035 * h, h, 0.038 * h), trunk, v(0, angle, 0))
    const near = r < 30
    for (let i = 0; i < (near ? 8 : 2); i++) {
      const a = i * 2.4 + angle
      const rr = 0.068 * h
      trunks.put(
        v(x + Math.cos(a) * rr, 0.075 * h, z - Math.sin(a) * rr),
        v(0.017 * h, 0.245 * h, 0.017 * h),
        trunk,
        v(0, a, 0.63)
      )
    }
    const shade = 0.73 + random() * 0.097
    for (let i = 0; i < (near ? 30 : 12); i++) {
      const angle = i * 2.399 + random() * 0.55
      const level = random()
      const length = h * (0.134 + random() * 0.29) * (0.97 - 0.38 * level)
      const col = new T.Color().setHSL(
        shade + random() * 0.047,
        0.56 + random() * 0.35,
        0.41 + 0.24 * random()
      )
      crowns.put(
        v(x, h * (0.56 + 0.42 * level), z),
        v(length * 0.35, length * 0.81, length),
        col,
        v(0.32 - 0.91 * level, angle, random() * 0.14)
      )
    }
  }
  for (let i = 0; i < 640; i++) {
    const a = i * 2.4,
      r = 13 + random() ** 1.51 * 86
    sprout(r * Math.cos(a), r * Math.sin(a), 6.8 + random() * 13, r)
  }
  for (let i = 0; i < 620; i++) {
    const a = i * 2.4,
      r = 7 + random() * 24
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const length = 0.32 + random() * 2.8
    for (let j = 0; j < 9; j++) {
      const shade = new T.Color().setHSL(0.712 + random() * 0.138, 0.65, 0.32 + random() * 0.39)
      plants.put(
        v(x, 0, z),
        v(0.18, 0.8, 0.97).multiplyScalar(length),
        shade,
        v(-0.21 - 0.72 * random(), j * 2.4 + a, random() * 0.28)
      )
    }
  }
  // Start with a small stand inside the landing patch and move root and crown together.
  const inner = Array.from({ length: 12 }, (_, i) => {
    const a = 2.4 * i
    const tree = place(root, new T.Group())
    const h = 6 + random() * 5.4
    const wood = batch(tree, new T.CylinderGeometry(0.23, 0.57, h, 9), bark, 1)
    wood.put(v(0, h * 0.5), v(1, 1, 1), trunk)
    const leaves = batch(tree, blade(), skin, 25)
    for (let j = 0; j < 25; j++) {
      const shade = new T.Color().setHSL(0.72 + random() * 0.11, 0.82, 0.42 + random() * 0.29)
      leaves.put(
        v(0, h * (0.74 + random() * 0.26)),
        v(1.1, 2.7, 3.3),
        shade,
        v(-0.45 + random() * 0.9, j * 2.4)
      )
    }
    const r = 0.78 + random() * 5
    const dx = Math.cos(a),
      dz = Math.sin(a)
    const hole = mesh(root, new T.CircleGeometry(0.24, 19), solid(0x1f1422), v(dx * r, 0.007, dz * r))
    hole.rotation.x = -Math.PI / 2
    return (a: number) => {
      const radius = r + (13 - r) * smooth(29.3 + i * 0.058, 32.7 + i * 0.14, a)
      tree.position.set(dx * radius, 0, dz * radius)
    }
  })
  return (t: number) => {
    for (const branch of inner) branch(t)
  }
}

const ground = `
 uniform float night, t;
 varying vec3 p;
 ${noise}
 void main(){
  float detail=fbm(p.xz*.52)+.31*n2(p.xz*8.)+.082*n2(p.xz*66.);
  float gleam=smoothstep(.48,.69,fbm(p.xz*.39+t*.023));
  vec3 c=mix(vec3(.093,.05,.107),vec3(.52,.22,.35),detail);
  c+=vec3(.41,.18,.055)*gleam*detail;
  c*=mix(.83,1.,smoothstep(1.,4.,length(p.xz)));
  vec2 U=p.xz-vec2(-6.,-4.);
  vec2 L=vec2(.88,-.48);
  float ao=smoothstep(.47,1.37,length(vec2(dot(U,L)/4.5,dot(U,vec2(-L.y,L.x))/2.57)));
  c*=mix(.083,1.,max(ao,1.-smoothstep(31.,37.,t)));
  c+=vec3(.61,.34,.096)*exp(-length(p.xz))*.75*smoothstep(58.,61.,t);
  c*=mix(vec3(1.),vec3(.24,.25,.49),night);
  float r=length(p-cameraPosition);
  vec3 haze=mix(vec3(1.,.68,.38),vec3(.105,.084,.21),night);
  gl_FragColor=vec4(mix(c,haze,1.-exp(-.046*r)),1.);
 }`

const organism = `
 varying vec3 N,P;
 varying float h;
 uniform float t,night;
 void main(){
   vec3 eye=normalize(cameraPosition-P),n=normalize(N);
   float spec=pow(max(0.,dot(reflect(-eye,n),normalize(vec3(-.62,.87,-.24)))),92.);
   float edge=pow(1.-abs(dot(n,eye)),1.8);
   vec3 c=.57+.43*cos(vec3(1.,3.32,5.)+h*5.+dot(eye,n)*4.+.74*t+P.x);
   float rays=pow(max(0.,sin(atan(n.x,n.z)*22.+sin(n.y*6.))),21.);
   c=mix(c,vec3(.69,.94,1.),.1+.43*edge);
   c+=vec3(.82,.91,1.)*(.14+.4*edge+spec+.23*rays);
   gl_FragColor=vec4(c,.12+.71*edge+.63*spec+.35*night+.23*rays);
 }`
export function adrift(t: number) {
  return v(
    1.14 * Math.sin(0.77 * t),
    1.76 + 0.21 * Math.sin(0.83 * t),
    2.37 + 0.75 * Math.cos(0.66 * t) - 4.8 * smooth(46, 57, t)
  )
}
function floaters(root: T.Group, t: T.IUniform, night: T.IUniform) {
  const r = randomSource(149)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t, night },
    vertexShader: `
   varying vec3 N,P;varying float h;
   uniform float t;
   void main(){
    h=normal.y;
    vec3 p=position;
    p.xz*=1.+.061*sin(t*4.+h*6.);
    N=mat3(modelMatrix)*normal;
    vec4 q=modelMatrix*vec4(p,1.);
    P=q.xyz;
    gl_Position=projectionMatrix*viewMatrix*q;
   }`,
    fragmentShader: organism,
  })
  const geo = new T.SphereGeometry(1, 34, 26)
  const surf = geo.attributes.position
  for (let i = 0; i < surf.count; i++) {
    const y = surf.getY(i),
      f = 0.86 + 0.22 * y
    surf.setXYZ(i, surf.getX(i) * f, y, surf.getZ(i) * f)
  }
  geo.computeVertexNormals()
  const glow = lit(0xffd485)
  const colony = Array.from({ length: 113 }, (_, i) => {
    const size = i === 0 ? 0.265 : 0.04 + 0.18 * r() ** 2
    const g = place(root, new T.Group())
    const body = mesh(g, geo, material)
    body.scale.setScalar(size)
    const core = mesh(g, new T.IcosahedronGeometry(0.24 * size, 1), glow, v(0, -size * 0.31, 0))
    core.scale.y = 0.7
    const x = r() * 17 - 8.5,
      y = 1 + r() ** 2 * 8,
      z = -6 + 12 * r()
    return { g, x, y, z }
  })
  const main = colony[0].g
  const pearl = flare(main, v(0, -0.081), 0.92, 0xffa474)
  for (let i = 0; i < 11; i++) {
    const p = new T.CatmullRomCurve3(
      Array.from({ length: 6 }, (_, j) =>
        v(0.06 * Math.cos(i * 2.4 + 0.42 * j), -0.21 - 0.036 * j, 0.06 * Math.sin(i * 2.4 - 0.4 * j))
      )
    )
    mesh(main, new T.TubeGeometry(p, 10, 0.0023, 5, false), glow)
  }
  return {
    main,
    update(a: number) {
      pearl.material.opacity = 0.61 + 0.3 * Math.sin(a * 2.2)
      colony.forEach(({ g, x, y, z }, i) => {
        g.position.set(
          x + 1.47 * Math.sin(i + a * 0.43),
          y + 0.45 * Math.sin(i + a * 0.63),
          z + 0.84 * Math.cos(i * 0.31 - a * 0.47) - Math.max(0, z) * smooth(47, 58, a)
        )
        g.rotation.y = a * 0.47
      })
      main.position.copy(adrift(a))
    },
  }
}
export function gateAt(t: number) {
  return v(0, -3.6 + 5.4 * smooth(57, 62.4, t), 0)
}
function doorway(root: T.Group) {
  const gate = place(root, new T.Group())
  const white = lit(0xfff5d7)
  for (const j of [-1, 1]) {
    box(gate, white, v(1.03 * j), 0.025, 3.6, 0.025)
    box(gate, white, v(0, j * 1.8), 2.06, 0.025, 0.025)
    for (const k of [-1, 1]) {
      flare(gate, v(1.03 * j, 1.8 * k), 2.8, 0xffbf8d)
    }
  }
  const aura = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { fade: { value: 0 } },
    vertexShader: `varying vec2 st; void main(){st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 st;
 uniform float fade;
 void main(){
  vec2 s=abs(st)-vec2(1.03,1.8);
  float a=length(max(s,0.))+min(max(s.x,s.y),0.);
  float pulse=.59*exp(-5.*abs(a))+.58*exp(-35.*abs(a));
  vec3 color=mix(vec3(1.,.68,.36),vec3(1.,.9,.73),fade);
  gl_FragColor=vec4(color,pulse+fade*(1.-smoothstep(-.05,.11,a)));
 }`,
  })
  mesh(gate, new T.PlaneGeometry(4.6, 5.9), aura)
  const glow = place(gate, new T.PointLight(0xffb455, 9, 8))
  return {
    gate,
    update(t: number) {
      gate.visible = t >= 57
      gate.position.copy(gateAt(t))
      const last = smooth(69, 72, t)
      glow.intensity = 7 + last * 6
      aura.uniforms.fade.value = last
    },
  }
}
function fireflies(root: T.Group, t: T.IUniform, night: T.IUniform) {
  const rand = randomSource(887)
  const data = new Float32Array(6500 * 3)
  for (let i = 0; i < data.length; i += 3) {
    data[i] = rand() * 32 - 16
    data[i + 1] = rand() * 12
    data[i + 2] = rand() * 32 - 16
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(data, 3))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t, night },
    blending: T.AdditiveBlending,
    vertexShader: `
 uniform float t,night;
 varying float a;
 void main(){
  vec3 p=position;
  p.xz+=.63*vec2(sin(t*.49+p.x),cos(t*.57+p.z));
  p.y+=.47*sin(t*.6+p.x);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  a=pow(.5+.5*cos(p.z+t*1.43),3.)*.92;
  gl_PointSize=clamp(24./max(-mv.z,1.),1.,13.);
  gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `
 varying float a;
 void main(){gl_FragColor=vec4(1.,.65,.26,a*(1.-smoothstep(0.,.5,length(gl_PointCoord-.5))));}
 `,
  })
  place(root, new T.Points(geo, material))
}

export function forest(scene: T.Scene) {
  const root = place(scene, new T.Group()),
    t = { value: 0 },
    night = { value: 0 }
  const wood = woods(root, t, night)
  const horizonGeo = new T.IcosahedronGeometry(1, 1)
  const horizon = batch(root, horizonGeo, new T.MeshBasicMaterial({ color: 0xffffff }), 3400)
  const random = randomSource(37812)
  for (let i = 0; i < 3400; i++) {
    const r = 84 + random() * 151,
      a = i * 2.399
    const z = Math.sin(a) * r,
      x = Math.cos(a) * r
    const h = 4 + 7 * random() + Math.sin(x * 0.063) * 2.9
    const shade = 0.73 + 0.24 * random()
    const rise = smooth(84, 205, r)
    horizon.put(
      v(x, 4, z),
      v(4, h - rise * 3, 4),
      new T.Color(0.49 * shade, 0.116 * shade, 0.229 * shade).lerp(new T.Color(0.93, 0.41, 0.18), rise)
    )
  }
  const floor = mesh(
    root,
    new T.PlaneGeometry(3000, 3000),
    new T.ShaderMaterial({
      uniforms: { t, night },
      vertexShader: `varying vec3 p;
 void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: ground,
    })
  )
  floor.rotation.x = -Math.PI / 2
  const balloons = floaters(root, t, night)
  const door = doorway(root)
  fireflies(root, t, night)
  const source = place(root, new T.DirectionalLight(0xffac7b, 3.6), v(-13, 17, -40))
  const sunlight = flare(root, v(-11, 14, -32), 41, 0xffaf5e)
  return {
    root,
    floor,
    door: door.gate,
    life: balloons.main,
    update(a: number) {
      root.visible = a >= 29
      t.value = a
      night.value = smooth(34, 56, a)
      source.intensity = 3.7 - 3.26 * night.value
      ;(horizon.m.material as T.MeshBasicMaterial).color.setScalar(1 - 0.973 * night.value)
      sunlight.material.opacity = 1 - night.value
      wood(a)
      balloons.update(a)
      door.update(a)
    },
  }
}
