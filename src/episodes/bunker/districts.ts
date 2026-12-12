import * as T from 'three'
import { smooth, randomSource } from '../../core/time.ts'
import { v } from './camera'
const tau = Math.PI * 2
const vertex = `
 varying vec3 p,n,base; varying float longitude;
 varying float d;
 void main(){
   mat4 mv=modelMatrix*instanceMatrix;
   p=(mv*vec4(position,1.)).xyz;
   n=normalize(mat3(mv)*normal);
   base=instanceColor;
   vec3 r=(instanceMatrix*vec4(position,1.)).xyz;
   longitude=atan(r.x,-r.y)*4.;
   d=distance(p,cameraPosition);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
// World-space grids keep a consistent floor height even on very tall towers.
// Coarser luminous blocks replace the individual windows below a pixel.
const fragment = `
 varying vec3 p,n,base;varying float longitude;
 varying float d;
 uniform float night;
 float hash(vec2 s) {
   vec3 h=fract(s.xyx*vec3(.387,.281,.591));
   h+=dot(h,h.yzx+32.55);
   return fract((h.y+h.x)*h.z);
 }
 void main(){
   vec2 radial=normalize(p.xy);
   float y=4.-length(p.xy);
   float roof=abs(dot(n.xy,radial));
   float x=abs(n.z)<.5?p.z:longitude;
   vec2 q=vec2(x*204.,y*212.);
   vec2 f=fract(q);
   vec2 w=fwidth(q);
   vec2 border=min(f,1.-f);
   float windows=smoothstep(.13,.17,border.x)*smoothstep(.17,.26,border.y);
   float zone=hash(floor(vec2(x*2.1,p.z*4.1)+base.r));
   float live=hash(floor(q)+floor(19.*base.r));
   float dotLight=windows*smoothstep(.26+zone*.32,.84,live);
   float far=smoothstep(.34,1.3,max(w.x,w.y));
   float district=hash(floor(vec2(base.b*31.,base.r*23.)));
   float em=mix(dotLight,.022+.39*pow(hash(floor(q*.12)),2.),far);
   vec3 l=vec3(.0);
   for (int i=-1;i<=1;i++){
     vec3 a=vec3(0.,0.,float(i)*10.)-p;
     l+=vec3(1.,.737,.41)*max(0.,dot(n,normalize(a)))/(1.+dot(a,a)*.048);
   }
   vec3 wall=base*(.3+.65*smoothstep(0.,.132,y));
   wall*=vec3(.29,.33,.44)+1.4*l;
   vec3 lit=mix(vec3(1.,.64,.31),vec3(.68,.92,1.),smoothstep(.47,.86,base.b));
   float crown=smoothstep(.32,.34,y)*.38;
   float level=step(.93,fract(y*27.));
   float lamp=.035+1.65*pow(district,2.);
   vec3 light=lit*(em*(1.+lamp) + level*crown)*(1.-roof);
   float terrace=step(.978,fract(longitude*15.))+step(.978,fract(p.z*15.));
   light+=lit*roof*(terrace*.71+.09)*lamp;
   light=mix(light,light*vec3(.4,1.,1.35),smoothstep(.74,.85,base.b));
   float glass=mix(windows,.48,far)*(1.-roof);
   vec3 col=wall*mix(1.,.16,night)*(1.-glass*.57)+light*(.22+1.61*night);
   float sheen=pow(max(0.,dot(reflect(normalize(p-cameraPosition),n),normalize(vec3(0.,0.,10.)-p))),13.);
   col+=glass*vec3(.95,.67,.36)*sheen*(1.-night*.77);
   float fog=1.-exp(-.088*d);
   col=mix(col,mix(vec3(.86,.62,.486),vec3(.051,.088,.154),night),fog*.69);
   gl_FragColor=vec4(col,1.);
 }`

export function districts(root: T.Group) {
  const r = randomSource(12272)
  const night = { value: 0 }
  const buildings = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { night } }),
    61500
  )
  buildings.name = 'street'
  root.add(buildings)
  const dummy = new T.Object3D()
  let i = 0
  function place(a: number, z: number, w: number, h: number, b: number, d: number, color: T.Color) {
    dummy.rotation.z = a
    dummy.position.set(Math.sin(a) * d, -Math.cos(a) * d, z)
    dummy.scale.set(w, h, b)
    dummy.updateMatrix()
    buildings.setMatrixAt(i, dummy.matrix)
    buildings.setColorAt(i++, color)
  }
  const tint = new T.Color()
  for (let j = 0; j < 160; j++) {
    const a = ((j + 0.5) * tau) / 160
    for (let k = 0; k < 280; k++) {
      if (j % 16 === 7 || k % 14 === 10 || r() < 0.11) continue
      const z = -22.4 + 0.16 * k
      const district = Math.sin(j * 0.24 + Math.sin(k / 10)) * Math.cos(k * 0.19)
      const w = 0.044 + r() * (j === 0 || j === 159 ? 0.019 : 0.058),
        h = 0.042 + r() ** 2 * (0.128 + 0.245 * Math.abs(district)),
        b = 0.04 + r() * 0.074
      const az = a + (r() - 0.5) * (j === 0 || j === 159 ? 0.001 : 0.005)
      const tintLight = 0.32 + r() * 0.48
      tint.setRGB(tintLight * 0.98, tintLight, tintLight * (0.88 + r() * 0.37))
      const inward = 3.999 - h * 0.5
      place(az, z, w, h, b, inward, tint)
      if (h > 0.144 || r() < 0.32) {
        const cap = 0.007 + r() * 0.064
        place(az, z, w * 0.61, cap, b * 0.66, 3.999 - h - cap * 0.5, tint.multiplyScalar(0.84))
      }
    }
  }
  buildings.count = i
  const deck = new T.Mesh(
    new T.CylinderGeometry(4, 4, 45, 288, 1, false).rotateX(Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { night },
      side: T.BackSide,
      vertexShader: `varying vec3 pos,local;
    void main(){local=position;pos=(modelMatrix*vec4(local,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader: `uniform float night;varying vec3 pos,local;
     void main(){
       float axial=abs(local.z);
       float a=atan(local.x,-local.y);
       float lane=abs(fract(a*10.185916+.5)-.5)*.392699;
       float road=abs(fract((local.z+.08)/2.24+.5)-.5)*2.24;
       float d=distance(pos,cameraPosition);
       vec3 col=mix(vec3(.25,.28,.234),vec3(.04,.065,.094),night);
       if(lane<.033 || road<.054)col=mix(vec3(.235,.217,.209),vec3(.047,.074,.11),night);
       float edge=abs(lane-.032);float bar=abs(road-.041);
       float aa=fwidth(lane)*.5+.00046;
       float l=exp(-edge/aa)*min(1.,.0035/aa)+exp(-bar/aa)*min(1.,.0042/aa);
       col+=l*vec3(.95,.51,.17)*(.55+3.76*night);
       float marker=abs(fract(lane*147.)-.47);
       if(marker<.042 && lane<.032 && fract(axial*63.)>.43)col+=vec3(.5,.41,.28);
       if(axial>22.499)col=vec3(.17,.22,.24)+vec3(.79,.47,.21)*pow(max(0.,cos(length(local.xy)*67.)),54.);
       float block=abs(fract(local.z*6.25+.5)-.5)*.16;
       float stripe=abs(fract(a*25.46479+.5)-.5)*.15708;
       if(block<.009||stripe<.009)col*=.68;
       if(lane>.034&&lane<.049){
           col=mix(vec3(.39,.33,.31),vec3(.09,.12,.16),night);
           col*=1.-.22*step(.9,fract(a*4000.))*step(d,.4);
           col*=1.-.18*step(.9,fract(axial*478.))*step(d,.4);
       }
       float grain=fract(sin(dot(floor(vec2(axial,a)*541.),vec2(219.,337.)))*2445.);
       col*=.93+.14*grain;
       float k=(1.-exp(-d*.081))*.85;
       col=mix(col,mix(vec3(.86,.62,.486),vec3(.087,.14,.22),night),k);
       gl_FragColor=vec4(col,1.);
     }`,
    })
  )
  deck.name = 'street'
  root.add(deck)
  // Road vehicles and paired lights are animated in the local rotating frame.
  const cars = new T.InstancedMesh(
    new T.BoxGeometry(0.0033, 0.002, 0.0069),
    new T.MeshStandardMaterial({ color: 0xbebfc5, roughness: 0.57 }),
    1220
  )
  const lamps = new T.InstancedMesh(
    new T.BoxGeometry(0.001, 0.00054, 0.0006),
    new T.MeshBasicMaterial(),
    2440
  )
  const tops = new T.InstancedMesh(
    new T.BoxGeometry(0.00295, 0.00112, 0.00385),
    new T.MeshStandardMaterial({ color: 0x0e2635, metalness: 0.6, roughness: 0.24 }),
    cars.count
  )
  const roofs = new T.InstancedMesh(
    new T.BoxGeometry(0.00276, 0.00025, 0.0023),
    cars.material,
    cars.count
  )
  const traffic = Array.from({ length: 1220 }, (_, i) => {
    const s = i % 2 ? 1 : -1
    const a = s * (0.00085 + 0.00172 * (Math.floor(i / 2) % 4))
    const color = new T.Color(s > 0 ? 0xff5340 : 0xfff8e5)
    lamps.setColorAt(i * 2, color)
    lamps.setColorAt(i * 2 + 1, color)
    cars.setColorAt(i, new T.Color().setHSL(r(), 0.12, r() * 0.78 + 0.11))
    return {
      a,
      z: (Math.floor(i / 8) + r() * 0.6) * 0.093 + 11.3,
      speed: (0.034 - 0.0035 * Math.floor((Math.abs(a) % 0.007) * 560)) * s,
    }
  })
  cars.name = lamps.name = 'street'
  roofs.instanceColor = cars.instanceColor
  root.add(cars, lamps, tops, roofs)
  const trees = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.0038, 1),
    new T.MeshStandardMaterial({ roughness: 0.83 }),
    1296
  )
  const m = new T.Matrix4()
  for (let i = 0; i < 1296; i++) {
    const x = (0.042 + 0.004 * r()) * (i % 2 ? 1 : -1)
    trees.setMatrixAt(
      i,
      m.makeScale(0.8 + r() * 0.56, 1.1 + r() * 1.2, 0.94).setPosition(x, -3.993, 22 - i * 0.009)
    )
    trees.setColorAt(i, new T.Color().setHSL(r() * 0.17 + 0.142, 0.55, 0.09 + 0.05 * r()))
  }
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.00032, 0.00053, 0.0058, 6),
    new T.MeshStandardMaterial({ color: 0x4a392f }),
    trees.count
  )
  const poles = new T.InstancedMesh(
    new T.CylinderGeometry(0.00014, 0.00023, 0.011, 5),
    new T.MeshStandardMaterial({ color: 0x465766 }),
    260
  )
  const lampshade = new T.InstancedMesh(
    new T.BoxGeometry(0.0008, 0.0006, 0.0017),
    new T.MeshBasicMaterial({ color: 0xffda8f }),
    260
  )
  for (let i = 0; i < trunk.count; i++) {
    trees.getMatrixAt(i, m)
    const p = v().setFromMatrixPosition(m)
    trunk.setMatrixAt(i, m.makeTranslation(p.x, -3.997, p.z))
  }
  for (let i = 0; i < poles.count; i++) {
    const x = (i % 2 ? 1 : -1) * 0.0344,
      z = 19 - Math.floor(i / 2) * 0.028
    poles.setMatrixAt(i, m.makeTranslation(x, -3.9945, z))
    lampshade.setMatrixAt(i, m.makeTranslation(x, -3.989, z))
  }
  const deckTrim = new T.MeshStandardMaterial({ color: 0x9b8d72, roughness: 0.75 })
  for (const side of [-1, 1]) {
    for (const d of [0.034, 0.048]) {
      const kerb = new T.Mesh(new T.BoxGeometry(0.001, 0.00065, 40), deckTrim)
      kerb.position.set(d * side, -3.99956, 2)
      root.add(kerb)
    }
    const stripe = new T.Mesh(
      new T.BoxGeometry(0.00045, 0.00012, 40),
      new T.MeshBasicMaterial({ color: 0xb99f6f })
    )
    stripe.position.set(0.00058 * side, -3.99973, 2)
    root.add(stripe)
  }
  root.add(trees, trunk, poles, lampshade)
  const local = new T.PointLight(0xffdcbe, 13, 12)
  local.position.set(0, 0, 15)
  root.add(local)
  let near = false
  return {
    buildings,
    update(t: number, eye: T.Vector3) {
      const dark = smooth(12, 28, t)
      night.value = dark
      local.intensity = 13 - 7 * dark
      const inside = Math.hypot(eye.x, eye.y) < 4.2 && Math.abs(eye.z) < 22.84
      buildings.visible = trees.visible = cars.visible = lamps.visible = inside
      if (!inside) return
      for (const [i, c] of traffic.entries()) {
        const z = ((c.z - c.speed * t + 14.15 - 5.3) % 14.15) + 5.3
        const x = 3.999 * Math.sin(c.a),
          y = -3.999 * Math.cos(c.a)
        m.makeRotationZ(c.a).setPosition(x, y, z)
        cars.setMatrixAt(i, m)
        tops.setMatrixAt(i, m.setPosition(x, y + 0.00124, z))
        roofs.setMatrixAt(i, m.setPosition(x, y + 0.00179, z))
        for (const side of [0, 1]) {
          const k = side === 0 ? 1 : -1
          m.setPosition(x + 0.001 * k * Math.cos(c.a), y + 0.001 * k * Math.sin(c.a), z + 0.00351)
          lamps.setMatrixAt(i * 2 + side, m)
        }
      }
      tops.instanceMatrix.needsUpdate =
        roofs.instanceMatrix.needsUpdate =
        cars.instanceMatrix.needsUpdate =
        lamps.instanceMatrix.needsUpdate =
          true
      if (!near) {
        near = true
        roofs.boundingSphere =
          tops.boundingSphere =
          cars.boundingSphere =
          lamps.boundingSphere =
            new T.Sphere(v(), 23)
      }
    },
  }
}
