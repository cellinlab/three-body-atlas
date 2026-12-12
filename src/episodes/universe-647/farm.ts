import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
import { v, mesh, box, solid, rod, place, batch, sky, noise, ball } from './craft.ts'

const sun = v(-0.106, 0.324, -1).normalize()
const atmosphere = `
${noise}
varying vec3 dir;
uniform vec3 source;
uniform float t,night;
void main(){
 vec3 d=normalize(dir);
 float a=length(d-source),h=clamp(d.y,0.,1.);
 vec3 day=mix(vec3(1.,.78,.54),vec3(.13,.47,.69),smoothstep(0.,.69,h));
 float cloud=fbm(3.*d.xz/(.06+abs(d.y))+.008*t);
 day=mix(day,vec3(1.,.96,.85),smoothstep(.41,.84,cloud)*.76);
 day+=vec3(.9,.5,.16)*exp(-7.*a);
 vec3 dusk=mix(vec3(.19,.26,.39),vec3(.01,.022,.068),smoothstep(.0,.45,h));
 dusk+=vec3(.22,.42,.54)*(.25+.75*cloud)*exp(-5.*a);
 vec3 c=mix(day,dusk,night);
 c+=vec3(1.,.93,.81)*(.52*exp(-22.*a)+1.-smoothstep(.037,.039,a));
 if(t>=34.){
   h=abs(d.y);
   c=mix(vec3(.98,.86,.73), vec3(.13,.53,.76), smoothstep(.0,.84,h));
   c=mix(c,vec3(.94,.93,.91),smoothstep(.28,.77,cloud)*.73);
   c+=vec3(.93,.59,.34)*(exp(-5.*a)+1.-smoothstep(.036,.038,a));
   float r=abs(length(d-vec3(0.,-.12,-.95))-.78);
   vec3 band=.5+.5*cos((length(d-vec3(0.,-.12,-.95))-.74)*67.+vec3(0,2,4));
   c=mix(c,.56+.53*band,(1.-smoothstep(.025,.058,r))*.73);
   c*=1.-smoothstep(39.,47.9,t);
 }
 gl_FragColor=vec4(c,1.);
}`

function cottage(g: T.Group) {
  const wall = solid(0xfff3ce),
    wood = solid(0x633520),
    trim = solid(0x392219),
    roof = solid(0x873824),
    glass = solid(0x20435e)
  wall.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 surface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    surface=(modelMatrix*vec4(position,1.)).xyz;
  `
      )
    shader.fragmentShader =
      'varying vec3 surface;\n' +
      noise +
      '\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 p=vec2(surface.x+surface.z,surface.y);
    float grain=.36*n2(p*88.)+.64*fbm(p*3.);
    float shade=.56+.48*smoothstep(0.,.89,surface.y);
    shade*=1.-smoothstep(2.88,3.99,surface.y)*.38;
    outgoingLight*=shade*(.66+.54*grain);
    #include <opaque_fragment>
  `
      )
  }
  box(g, wall, v(0, 2), 10, 4, 7)
  box(g, trim, v(0, 0.13), 10.3, 0.26, 7.35)
  const peak = new T.CylinderGeometry(4, 4, 10, 3)
  peak.rotateZ(Math.PI / 2)
  peak.scale(1, 0.77, 1)
  mesh(g, peak, wall, v(0, 3.3))
  const s = solid(0x318cba),
    sill = solid(0xffefcf)
  const panels = batch(g, new T.BoxGeometry(), solid(0xffffff), 1300)
  for (const j of [-1, 1]) {
    box(g, roof, v(0, 5.1, j * 2.12), 11.3, 0.24, 5.13).rotation.x = j * 0.56
    for (let i = 0; i < 36; i++)
      for (let k = 0; k < 16; k++) {
        panels.put(
          v((i - 17.5) * 0.31, 6.65 - k * 0.169, j * (0.11 + k * 0.266)),
          v(0.3, 0.088, 0.35),
          new T.Color(0xb84623).multiplyScalar(0.54 + ((i * 7 + k * 29) % 11) * 0.06),
          v(0.52 * j)
        )
      }
    box(g, trim, v(0, 3.77, j * 4.22), 11.42, 0.24, 0.18)
    for (const x of [-3.25, 3.25]) {
      const z = j * 3.53
      box(g, trim, v(x, 2.05, z), 1.9, 2.04, 0.12)
      box(g, glass, v(x, 2.05, z + j * 0.06), 1.69, 1.88, 0.07)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          box(
            g,
            s,
            v(x + side * (0.51 + i * 0.084), 2.05, z + j * (0.11 + 0.027 * (i % 2))),
            0.093,
            1.85,
            0.046
          )
        for (let i = 0; i < 8; i++)
          box(g, wood, v(x + side * 1.22, 1.27 + i * 0.23, z), 0.51, 0.22, 0.08)
      }
      for (let i = -1; i < 2; i++) box(g, sill, v(x, 2.05 + i * 0.53, z + j * 0.17), 1.74, 0.052, 0.04)
      box(g, sill, v(x, 2.05, z + j * 0.18), 0.055, 1.85, 0.04)
      box(g, sill, v(x, 1, z + j * 0.14), 2.1, 0.14, 0.4)
    }
  }
  for (const j of [-1, 1]) {
    box(g, wood, v(j * 1.12, 1.44, 3.71), 0.158, 2.85, 0.21)
    box(g, wood, v(j * 1.12, 2.81, 4.07), 0.14, 0.14, 1.12)
    rod(g, trim, v(j * 1.12, 2.15, 3.76), v(j * 1.12, 2.81, 4.51), 0.07)
    for (let i = 0; i < 11; i++)
      panels.put(
        v(j * 4.96, 0.185 + i * 0.32, 3.5),
        v(0.39, 0.29, 0.14),
        new T.Color(0xb48b66).multiplyScalar(0.87 + 0.11 * (i % 3))
      )
  }
  box(g, roof, v(0, 3.018, 4.13), 2.79, 0.15, 1.31).rotation.x = 0.218
  box(g, trim, v(0, 2.95, 3.77), 2.66, 0.22, 0.19)
  box(g, trim, v(0, 2.86, 4.77), 2.84, 0.12, 0.13)
  for (let i = 0; i < 13; i++)
    box(g, wood, v((i - 6) * 0.21, 3.108, 4.14), 0.045, 0.061, 1.32).rotation.x = 0.218
  for (const y of [0.5, 1.94, 2.37]) box(g, trim, v(0, y, 3.689), 1.71, 0.09, 0.036)
  for (const j of [-1, 1]) {
    for (const y of [0.5, 1.94, 2.37]) ball(g, roof, v(j * 0.72, y, 3.722), 0.039, 8)
    box(g, wood, v(j * 3.15, 0.71, 3.72), 1.97, 0.36, 0.46)
  }
  const flower = batch(g, new T.IcosahedronGeometry(1), solid(0xffffff), 510)
  const rand = randomSource(912)
  for (const j of [-1, 1])
    for (let i = 0; i < 245; i++) {
      const rose = i % 5 === 0
      flower.put(
        v(
          j * 3.15 + 1.055 * (rand() * 2 - 1),
          0.957 + 0.098 * Math.sin(i * 3.3) + (rose ? 0.098 : 0),
          3.53 + rand() * 0.46
        ),
        v(0.053, rose ? 0.057 : 0.11, 0.044),
        new T.Color(rose ? (i % 2 === 0 ? 0xff442d : 0xffd5a1) : 0x69883e).multiplyScalar(
          0.44 + 0.97 * rand()
        )
      )
    }
  box(g, trim, v(0, 1.4, 3.54), 2, 2.8, 0.12)
  for (let i = 0; i < 9; i++) box(g, wood, v((i - 4) * 0.18, 1.4, 3.62), 0.175, 2.52, 0.1)
  ball(g, solid(0xe7b55e, 0.2), v(0.62, 1.4, 3.73), 0.083)
  box(g, wall, v(2.88, 5.88, -1), 1, 3.2, 1)
  box(g, roof, v(2.88, 7.47, -1), 1.21, 0.23, 1.21)
  const metal = solid(0xbfc6c5, 0.38, 0.31)
  for (let i = 0; i < 3; i++) {
    const p = place(g, new T.Group(), v(2 + i * 0.68, 0, 4.67))
    rod(p, metal, v(0, 0.12), v(0, 1.68), 0.22)
    for (const j of [-1, 1])
      for (const y of [0.41, 1.25]) {
        rod(p, metal, v(j * 0.21, y - 0.32), v(j * 0.285, y + 0.33), 0.073)
        ball(p, trim, v(j * 0.285, y + 0.33), 0.082)
      }
    rod(p, trim, v(0, 1.4), v(0, 1.56), 0.224)
    for (const y of [0.22, 0.64, 1.077, 1.35]) rod(p, trim, v(0, y), v(0, y + 0.039), 0.224)
    rod(p, trim, v(), v(0, 0.23), 0.24)
    ball(p, new T.MeshBasicMaterial({ color: 0x79d6f0 }), v(0, 1.48, 0.229), 0.038)
  }
}

function grove(g: T.Group) {
  const rng = randomSource(821)
  const leaves = batch(g, new T.IcosahedronGeometry(1, 0), solid(0xffffff), 15600)
  const halo = batch(g, new T.OctahedronGeometry(), solid(0xffffff), 62500)
  const bark = solid(0x4a3020)
  for (const [x, z, scale] of [
    [-9, 4, 1],
    [-13, -5, 0.8],
    [9, -1, 1.17],
    [14, 7, 0.83],
    [16, -4, 0.71],
    [-6, -8, 0.98],
  ]) {
    rod(g, bark, v(x, 0, z), v(x, 7 * scale, z), 0.45 * scale, 0.09 * scale)
    for (let j = 0; j < 18; j++) {
      const y = (4 + rng() * 4) * scale
      const r = (9 - y / scale) * rng() * 0.72 * scale
      const o = v(x + r * Math.sin(j * 2.4), y + scale, z + r * Math.cos(j * 2.4))
      rod(g, bark, v(x, y * 0.57, z), o, 0.125, 0.045)
      for (let k = 0; k < 132; k++) {
        const off = v(rng() - 0.5, rng() - 0.5, rng() - 0.5)
          .normalize()
          .multiplyScalar(rng() * 1.56 * scale)
        const col = new T.Color().setHSL(
          0.181 + rng() * 0.058,
          0.54 + rng() * 0.25,
          0.16 + 0.21 * rng() + 0.078 * off.y
        )
        leaves.put(
          off.add(o),
          v(0.36, 0.17, 0.26).multiplyScalar((0.35 + rng()) * scale),
          col,
          v(rng(), rng() * 6, rng())
        )
        for (let i = 0; i < 4; i++)
          halo.put(
            off.clone().add(v(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.68)),
            v(0.137, 0.018, 0.071),
            col,
            v(rng(), rng() * 6, rng())
          )
      }
    }
  }
}

const wheatVertex = `
uniform float t,night;
varying vec3 tint;
varying vec3 tex;
void main(){
 tex=position;
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 float w=sin(p.x*.67+p.z*.74+2.*t)+sin(p.z*3.71-.77*t+sin(.43*p.x));
 p.x+=.085*p.y*p.y*(1.45+w);p.z+=.08*p.y*p.y*sin(t+p.x*.26);
 tint=instanceColor*(.25+.56*p.y+.095*w)*mix(vec3(1.),vec3(.23,.28,.44),night);
 tint+=smoothstep(.6,.66,p.y)*vec3(.12,.084,.04)*(1.-night);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const wheatFragment = `
varying vec3 tint;
varying vec3 tex;
void main(){
 float k=tex.y*44.-max(abs(tex.x),abs(tex.z))*16.;
 float grain=sin(k*3.14)*.18*(1.-smoothstep(.36,.91,fwidth(k)));
 vec3 ear=tint*(.97+grain)+vec3(.18,.13,.06)*smoothstep(.022,.04,max(abs(tex.x),abs(tex.z)));
 gl_FragColor=vec4(mix(tint,ear,smoothstep(.58,.68,tex.y)),1.);
}`
function crops(g: T.Object3D, t: T.IUniform, night: T.IUniform) {
  const rng = randomSource(647)
  const stalk = new T.BufferGeometry()
  const positions: number[] = []
  for (let j = 0; j < 2; j++) {
    const add = (x: number, y: number, z: number) => positions.push(...(j ? [z, y, x] : [x, y, z]))
    for (const [a, b, c, d] of [
      [0, 0.62, 0.009, 0.006],
      [0.59, 0.88, 0.019, 0.04],
      [0.88, 1.03, 0.04, 0.002],
    ]) {
      add(-c, a, 0)
      add(c, a, 0)
      add(-d, b, 0)
      add(-d, b, 0)
      add(c, a, 0)
      add(d, b, 0)
    }
    add(-0.018, 0.927, 0)
    add(-0.015, 0.921, 0)
    add(-0.065, 1.11, 0.018)
    add(0.013, 0.889, 0)
    add(0.017, 0.884, 0)
    add(0.061, 1.089, 0)
    add(-0.03, 0.32, 0)
    add(0.03, 0.24, 0)
    add(0.2, 0.69, 0.09)
    add(-0.026, 0.42, 0)
    add(-0.19, 0.73, 0.03)
    add(0.026, 0.53, 0)
  }
  stalk.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const mat = new T.ShaderMaterial({
    vertexShader: wheatVertex,
    fragmentShader: wheatFragment,
    uniforms: { t, night },
    side: T.DoubleSide,
  })
  const { m, put } = batch(g, stalk, mat, 87000)
  m.castShadow = false
  for (let i = 0; i < 87000; i++) {
    const x = (rng() - 0.5) * (i < 49000 ? 27 : 78),
      z = i < 49000 ? 11 + rng() * 30 : -30 + rng() * 89
    if (Math.abs(x) < 1.12 || Math.abs(z - 10) < 1.2 || (z < 10 && Math.abs(x) < 17 && z > -10))
      continue
    const s = 0.81 + 0.39 * rng()
    put(
      v(x, 0, z),
      v(1, s, 1),
      new T.Color(1, 0.64 + rng() * 0.19, 0.21 + rng() * 0.21).multiplyScalar(0.73 + 0.23 * rng()),
      v(0, rng() * 3)
    )
  }
}
export function farm(scene: T.Scene) {
  const g = place(scene, new T.Group()),
    t = { value: 0 },
    night = { value: 0 }
  const skybox = sky(scene, atmosphere, { t, night, source: { value: sun } })
  const random = randomSource(112)
  const base = mesh(
    g,
    new T.PlaneGeometry(12000, 12000),
    new T.ShaderMaterial({
      uniforms: { t, night },
      vertexShader: `
 varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `
 ${noise}
 varying vec3 p;
 uniform float t,night;
 void main(){
 vec2 q=mod(p.xz+500.,1000.)-500.;
 float r=length(cameraPosition-p);
 vec2 grid=abs(q);
 float detail=fbm(q*.14)+.24*n2(q*4.);
 float rows=smoothstep(0.,1.5,r/400.)*.13*step(.45,fract(q.x*.055));
 float plot=hash(floor(q/100.));
 float ridges=smoothstep(.34,.56,plot);
 rows+=.06*sin(mix(q.x,q.y,ridges)*3.);
 vec3 c=mix(vec3(.42,.23,.09),vec3(1.,.8,.35),detail+rows);
 c*=mix(vec3(.57,.8,.66),vec3(1.05,1.,.9),plot);
 vec2 E=abs(fract(q/100.)-.5);
 if(max(E.x,E.y)>.49)c*=.69;
 if(max(E.x,E.y)>.498)c*=.64;
 if(max(grid.x,grid.y)<32.)c=mix(vec3(.17,.26,.15),vec3(.59,.65,.33),detail);
 if(grid.x<1.18||grid.y<.8||length(q)<15.)c=mix(vec3(.23,.26,.12),vec3(.55,.57,.25),detail);
 float river=abs(q.y-10.);
 if(river<1.1){
 float tip=fbm(vec2(q.x*2.+t,-q.y*17.+t*.39))+.17*n2(q*31.+.4*t);
 c=mix(vec3(.11,.24,.26),vec3(.43,.72,.79),tip);
 c+=smoothstep(.82,.91,tip)*.7;
 }
 c=mix(c,vec3(.94,.82,.62),smoothstep(155.,5100.,r));
 c*=mix(vec3(1.),vec3(.12,.23,.39),night);
 gl_FragColor=vec4(c,1.);
 }`,
    })
  )
  base.rotation.x = -Math.PI / 2
  base.castShadow = false
  const home = place(g, new T.Group())
  cottage(home)
  grove(home)
  const stems = batch(home, new T.ConeGeometry(1, 1, 3), solid(0xffffff), 20500)
  const bloom = batch(home, new T.IcosahedronGeometry(1), solid(0xffffff), 1270)
  for (let i = 0; i < 20100; i++) {
    const x = random() * 24 - 12,
      z = random() * 9
    if (
      Math.abs(x) < 1 ||
      (Math.abs(x) < 5 && z < 3.76) ||
      (x > 1.8 && x < 3.9 && Math.abs(z - 4.7) < 0.47)
    )
      continue
    const h = 0.061 + 0.23 * random()
    stems.put(
      v(x, h * 0.47, z),
      v(0.024, h, 0.024),
      new T.Color(0x7f9534).multiplyScalar(0.37 + random()),
      v(0.31, random() * 6, 0.41)
    )
    if (i % 19 === 0)
      bloom.put(
        v(x, h * 0.88, z),
        v(0.052, 0.033, 0.052),
        new T.Color(i % 3 === 0 ? 0xff9f28 : 0xfff4ce)
      )
  }
  const pad = mesh(home, new T.CircleGeometry(1, 72), solid(0x78843c), v(0, 0.014, 0))
  pad.scale.set(16, 8.8, 1)
  pad.rotation.x = -Math.PI / 2
  const stones = batch(g, new T.IcosahedronGeometry(1, 0), solid(0xffffff), 750)
  for (let i = 0; i < 560; i++) {
    const x = (random() - 0.5) * 82,
      z = 10 + (random() > 0.5 ? 1 : -1) * (1 + random() * 0.34)
    const r = 0.09 + random() * 0.18
    stones.put(
      v(x, 0.021, z),
      v(r, r * 0.63, r),
      new T.Color(0x9b8371).multiplyScalar(0.55 + random() * 0.69)
    )
  }
  for (let i = 0; i < 92; i++) {
    const z = 4 + i * 0.63
    if (Math.abs(z - 10) < 1.1) continue
    for (const sign of [-1, 1])
      stones.put(
        v(sign * 0.43, 0.015, z),
        v(0.62, 0.12, 0.5),
        new T.Color(0xcbb18c).multiplyScalar(0.54 + random() * 0.55)
      )
  }
  crops(g, t, night)
  const copies = place(g, new T.Group())
  const plots = batch(copies, new T.BoxGeometry(), solid(0xffffff), 2500)
  const gardens = batch(copies, new T.IcosahedronGeometry(1, 1), solid(0xffffff), 500)
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      if (!x && !z) continue
      const p = v(x * 1000, 0, z * 1000)
      plots.put(v(0, 2).add(p), v(10, 4, 7), new T.Color(0xfff4dc))
      for (const side of [-1, 1]) {
        plots.put(
          v(0, 5.1, side * 2.12).add(p),
          v(11, 0.35, 5.13),
          new T.Color(0x98422d),
          v(side * 0.56)
        )
        for (let j = 0; j < 3; j++)
          gardens.put(v(side * (9 + 2 * j), 4, j * 5 - 5).add(p), v(3, 5, 3), new T.Color(0x497125))
      }
    }
  const warm = new T.Color(0xffdea3),
    cold = new T.Color(0xb9d9ff)
  const sunLight = place(scene, new T.DirectionalLight(0xffefb0, 2.65), sun.clone().multiplyScalar(80))
  sunLight.castShadow = true
  sunLight.shadow.mapSize.set(2048, 2048)
  Object.assign(sunLight.shadow.camera, {
    left: -27,
    right: 27,
    top: 23,
    bottom: -23,
    near: 2,
    far: 180,
  })
  sunLight.shadow.normalBias = 0.017
  sunLight.shadow.bias = -0.00013
  sunLight.shadow.autoUpdate = false
  let cached = false
  return {
    home,
    g,
    update(a: number, renderer: T.WebGLRenderer) {
      t.value = a
      g.visible = a < 34
      skybox.visible = a < 48
      const dark = (night.value = smooth(25.7, 27.6, a) * (1 - smooth(32.8, 34, a)))
      sunLight.color.copy(warm).lerp(cold, dark)
      sunLight.intensity = a >= 48 ? 0 : 3.9 - 3.36 * dark
      renderer.shadowMap.enabled = a < 34
      renderer.shadowMap.type = T.PCFSoftShadowMap
      if (!cached && a < 34) {
        sunLight.shadow.needsUpdate = true
        cached = true
      }
    },
  }
}
