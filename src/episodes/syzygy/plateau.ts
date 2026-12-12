import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
import { roads } from '../human-computer/roads.ts'
import { rise, drift } from './physics.ts'

// Beyond the surveyed six-kilometre square the plain rolls into ridges.
// A periodic ridge function has no seam at the negative X axis.
export function terrainY(x: number, z: number) {
  const r = Math.hypot(x, z)
  const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 3200)
  if (edge === 0) return 0
  const a = Math.atan2(z, x)
  let rock = 0.0
  for (let k = 1; k <= 16; k *= 2)
    rock +=
      Math.abs(
        Math.cos(a * 11 * k + Math.sin(0.0014 * k * r)) *
          Math.sin(0.0013 * k * r + 3 * Math.sin(k * 8 * a))
      ) / k
  return (
    smooth(0, 2600, edge) * (0.38 + rock) * 415 * Math.exp(-edge / 8600) -
    Math.max(0, r - 4500) ** 2 / 27000
  )
}

function ground(dirt: T.Texture) {
  const geo = new T.PlaneGeometry(2, 2, 280, 280).rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const coord = (u: number) => u * 5600 + Math.pow(u, 7) * 35000
  for (let i = 0; i < pos.count; i++) {
    const x = coord(pos.getX(i)),
      z = coord(pos.getZ(i))
    pos.setXYZ(i, x, terrainY(x, z), z)
    geo.attributes.uv.setXY(i, x / 5, z / 5)
  }
  geo.computeVertexNormals()
  dirt.colorSpace = T.SRGBColorSpace
  dirt.wrapS = dirt.wrapT = T.RepeatWrapping
  dirt.anisotropy = 8
  const time = { value: 0 }
  const mat = new T.MeshStandardMaterial({
    map: dirt,
    roughness: 0.98,
    bumpMap: dirt,
    bumpScale: 0.027,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.epoch = time
    s.vertexShader =
      'varying vec3 earth;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n earth=position;')
    s.fragmentShader =
      `
     varying vec3 earth;
     uniform float epoch;
     float rect(float x,float edge,float aa){return 1.-smoothstep(edge-aa,edge+aa,abs(x));}
     // The difference of the two closest Voronoi distances goes to zero
     // exactly where two stones part.
     vec2 cracks(vec2 p){
       vec2 lo=vec2(10.);
       for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
         vec2 n=vec2(float(i),float(j)),k=n+floor(p);
         vec2 h=fract(sin(vec2(dot(k,vec2(71.3,37.1)),dot(k,vec2(92.4,238.2))))*4408.1);
         vec2 q=n+.15+.7*h-fract(p);
         float d=dot(q,q);
         lo=vec2(min(lo.x,d),min(lo.y,max(lo.x,d)));
       }
       return sqrt(lo);
     }
   ` +
      roads +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec2 p=earth.xz, q=abs(p);
     vec3 grit=texture2D(map,vMapUv).rgb;
     vec3 stain=texture2D(map,p*.008+vec2(.15,.19)).rgb;
     float ridge=texture2D(map,p*.00023).r;
     float span=max(q.x,q.y);
     float footprint=clamp(length(fwidth(p))*.32,.007,12.);
     float plate=rect(max(q.x,q.y),3000.,1.)*step(48.,q.x);
     vec2 unit=vec2((q.x-48.)/59.04,q.y/60.);
     vec2 cell=abs(fract(unit)-.5);
     float block=rect(cell.x,.458,footprint/59.)*rect(cell.y,.466,footprint/60.);
     float wheel=avenue(abs(q.x-35.),2.2,.21,footprint)*rect(q.x-35.,4.,footprint);
     vec3 base=grit*(.52+1.01*stain.r)*(1.13-.16*wheel);
     base*=1.-.26*rect(q.x,5.,.24)-.23*rect(q.x-7.,.6,.08);
     base*=1.-.34*rect(abs(q.x-2.1),.12,.03);
     base*=1.-.15*rect(abs(q.y-37.),.7,.11)*rect(q.x,18.,.4);
     base*=1.-plate*block*(.77-.27*smoothstep(13.,23.,epoch));
     float mark=mod(floor(unit.x/5.)+floor(unit.y/5.),2.);
     base*=vec3(.87,.79,.75)*(.69+.76*ridge);
     if(span<170.){
       vec2 ds=cracks(.126*p+.097*stain.rg+.034*grit.rg);
       float gap=ds.y-ds.x;
       float width=.038*smoothstep(18.,29.,epoch-span*.043)*(1.-smoothstep(60.,170.,span));
       base*=1.-.94*(1.-smoothstep(width,width+.012,gap))*smoothstep(0.,.001,width);
       base+=.04*vec3(1.,.67,.29)*rect(gap-width,.015,.008)*smoothstep(0.,.001,width);
     }
     vec3 traces=plains(base,p,map,.38+.32*mark,.0,ridge);
     base=mix(base,traces,1.-smoothstep(4650.,7350.,span));
     base*=1.-.9*smoothstep(3100.,5500.,span)*smoothstep(160.,1700.,cameraPosition.y);
     base*=1.-.35*rect(span,29.,.5);
     diffuseColor.rgb*=mix(base,vec3(.001,.003,.006),smoothstep(6600.,10600.,length(p)));
   `
      )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  return { mesh, time }
}

export function plateau(scene: T.Scene, dirt: T.Texture) {
  const floor = ground(dirt)
  scene.add(floor.mesh)
  // Independent fragments trail the larger stone courses. Scatter is fixed
  // at birth; scrubbing never integrates or rerolls a particle.
  const rng = randomSource(3668)
  const n = 1740
  const rocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ flatShading: true, roughness: 0.93 }),
    n
  )
  rocks.frustumCulled = false
  rocks.castShadow = rocks.receiveShadow = true
  const data = Array.from({ length: n }, (_, i) => {
    const fine = i < 430,
      mid = i < 950
    const radius = fine ? rng() * 9 : mid ? 6 + rng() * 21 : 24 + rng() ** 2 * 88
    const angle = rng() * Math.PI * 2
    const x = radius * Math.cos(angle) + (fine ? -49 : 0)
    const z = radius * Math.sin(angle) + (fine ? 2 : 0)
    const size = (fine ? 0.003 : mid ? 0.08 : 0.019) + (fine ? 0.037 : mid ? 0.84 : 0.34) * rng() ** 4
    const tint = new T.Color(0xb39b77).multiplyScalar(0.2 + 0.86 * rng())
    rocks.setColorAt(i, tint)
    return {
      x,
      z,
      size,
      release: (fine ? 8.4 : mid ? 20 : 14) + rng() * (fine ? 9 : 11),
      a: rng() * 1.7 - 0.85,
      b: rng() - 0.5,
      c: rng() * 3,
      y: mid ? rng() * Math.min(15, (30 - radius) * 0.83) : 0,
    }
  })
  const point = new T.Object3D()
  scene.add(rocks)
  const clock = { value: 0 },
    pixels = { value: 0 }
  const geom = new T.BufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 21500 * 3 }, () => rng()),
      3
    )
  )
  const dust = new T.Points(
    geom,
    new T.ShaderMaterial({
      uniforms: { clock, pixels },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
    uniform float clock,pixels;
    varying float light;
    void main(){
      float fine=step(.5,position.x);
      vec3 p=(position*2.-1.)*vec3(75.,1.,85.);
      p.x=mod(p.x+clock*.73+75.,150.)-75.;
      float seed=fract(sin(p.z*12.31)*3181.);
      float dt=max(0.,clock-7.8-14.*position.y-6.*seed);
      float h=dt*dt*(.034+.0108*dt);
      p+=vec3(.062,1.,-.24)*h;
      p.y+=.12+seed*seed*13.*fine+.13*sin(clock+p.z*6.);
      p.xz+=(.17+dt*.21)*vec2(sin(seed*5.+clock*.6),cos(seed*16.+dt*.24));
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      light=(.05+.31*seed)*smoothstep(.0,.42,p.y)*smoothstep(.83,2.,-v.z)*(1.-smoothstep(100.,390.,-v.z));
      gl_PointSize=clamp(pixels*(.002+.043*seed*seed)/max(.01,-v.z),1.,12.);
    }`,
      fragmentShader: `
     varying float light;
     void main(){
      vec2 p=gl_PointCoord-.5;
      gl_FragColor=vec4(1.,.72,.48,light*(1.-smoothstep(.08,.25,dot(p,p))));
     }`,
    })
  )
  dust.frustumCulled = false
  scene.add(dust)
  const bias = new T.Vector3()
  return function update(t: number, cam: T.PerspectiveCamera, height: number) {
    clock.value = floor.time.value = t
    pixels.value = (height * 0.5) / Math.tan((cam.fov * Math.PI) / 360)
    for (let i = 0; i < data.length; i++) {
      const { x, z, y, size, release, a, b, c } = data[i]
      const h = rise(t, release)
      const flight = Math.max(0, t - release)
      const spread = h * 0.16 + flight * 0.43
      point.position
        .set(x + spread * a, y + size * 0.5, z + spread * b)
        .add(drift(h * (1 + 0.38 * b), bias))
      point.rotation.set(c + flight * a, c + 0.22 * flight, 0.76 + flight * b)
      point.scale.set(size, size * (0.4 + Math.abs(b)), size * 0.67)
      point.updateMatrix()
      rocks.setMatrixAt(i, point.matrix)
    }
    rocks.instanceMatrix.needsUpdate = true
  }
}
