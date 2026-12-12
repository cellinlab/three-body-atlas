import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { randomSource, smooth } from '../../core/time.ts'
import { track, V } from './course.ts'

const sun = V(-0.55, 0.33, -1).normalize()

function river(scene: T.Scene) {
  const mirror = new Reflector(new T.PlaneGeometry(1700, 4000), {
    textureWidth: 1024,
    textureHeight: 512,
    clipBias: 0.001,
    multisample: 0,
  })
  const shader = mirror.material as T.ShaderMaterial
  const clock = { value: 0 },
    path = { value: new T.Vector3() }
  const rng = randomSource(92)
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 * 4 }, () => rng() * 255),
    256,
    256
  )
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.magFilter = T.LinearFilter
  noise.minFilter = T.LinearMipmapLinearFilter
  noise.generateMipmaps = true
  noise.needsUpdate = true
  Object.assign(shader.uniforms, { clock, path, grain: { value: noise }, sun: { value: sun } })
  shader.vertexShader = `uniform mat4 textureMatrix;
 varying vec4 reflectCoord; varying vec3 wp;
 void main(){
   reflectCoord=textureMatrix*vec4(position,1.);
   wp=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`
  shader.fragmentShader = `varying vec4 reflectCoord; varying vec3 wp;
 uniform sampler2D tDiffuse,grain;
 uniform vec3 path,sun; uniform float clock;
 void main(){
   vec2 p=wp.xz;
   vec3 sight=cameraPosition-wp;
   float dist=length(sight);vec3 eye=normalize(sight);
   float c=cos(path.z),s=sin(path.z);
   vec2 q=mat2(c,s,-s,c)*(p-path.xy);
   float w=abs(q.x);
   float age=clock*.42;
   vec3 n1=texture2D(grain,(p*vec2(1.,2.7)+vec2(age,-age))/214.).xyz;
   vec3 n2=texture2D(grain,(p*vec2(1.4,.72)+age*.57)/630.).zxy;
   vec3 n3=texture2D(grain,(p*vec2(2.1,7.5)-age*2.4)/130.).xyz;
   vec3 n=n1-.5+(n2-.5)*1.4+(n3-.5)*.6;
   float d=106.-q.y;
   float speed=1.-smoothstep(46.,61.,clock);
   float hull=15.8*sqrt(max(0.,1.-pow(min(1.,abs(q.y/106.)),4.)));
   float band=abs(w-hull);
   float rim=exp(-band*.27)*(1.-smoothstep(106.,108.,abs(q.y)));
   float lead=abs(w-3.0*sqrt(abs(d))-.075*d);
   float stern=exp(-abs(q.x)*.082)*smoothstep(84.,112.,-q.y)*exp(-max(0.,-q.y-112.)*.008);
   float vee=exp(-lead/(2.+abs(d)*.025))*smoothstep(-1.,6.,d)*(1.-smoothstep(25.,370.,d));
   float wake=(rim*.71+vee*.57+stern*.88)*(.32+.68*speed);
   float wave=sin(lead*1.35-clock*2.8+n.x*.35);
   vec3 normal=normalize(vec3(.102*n.x,1.,.12*n.y+wave*vee*.24));
   vec2 uv=reflectCoord.xy/reflectCoord.w;
   vec3 mirror=texture2D(tDiffuse,clamp(uv+normal.xz*(.023+1.1/max(8.,dist)),.002,.998)).rgb;
   float fresnel=.19+.8*pow(1.-max(.0,dot(eye,normal)),3.5);
   float light=pow(max(0.,dot(reflect(-eye,normal),sun)),410.);
   vec3 col=mix(vec3(.012,.082,.077)*(.89+n.z*.24),mirror,fresnel)+light*vec3(2.,1.43,.75);
   float wash=smoothstep(.16,1.02,wake*(.84+.62*n.z)+.26*wave*vee);
   col=mix(col,vec3(.79,.84,.8)*(.8+.58*n.x),wash);
   gl_FragColor=vec4(mix(col,vec3(.75,.68,.57),smoothstep(420.,1650.,dist)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`
  mirror.rotation.x = -Math.PI / 2
  scene.add(mirror)
  return {
    update(t: number) {
      const { x, z, yaw } = track(t)
      clock.value = t
      path.value.set(x, z, yaw)
    },
    dispose() {
      mirror.getRenderTarget().dispose()
      noise.dispose()
    },
  }
}

function land(scene: T.Scene) {
  const rng = randomSource(401)
  const coast = (z: number, s: number) =>
    112 + 6 * Math.sin(0.022 * z + s) + 3 * Math.sin(0.051 * z) + 1.4 * Math.cos(0.099 * z)
  const slope = (x: number, z: number) => {
    const d = Math.abs(x) - coast(z, Math.sign(x))
    const range =
      Math.sin(0.027 * z + 0.04 * d) +
      0.52 * Math.sin(0.076 * z - 0.037 * d) +
      0.32 * Math.sin(0.2 * z + d * 0.13) +
      0.14 * Math.sin(1.8 * d + z)
    return (
      -0.05 +
      Math.min(d * 0.68, 3) +
      smooth(4, 136, d) * (34 + range * 14 + 15 * Math.sin(z * 0.014)) +
      smooth(110, 530, d) * (105 + 51 * Math.sin(0.011 * z + d * 0.032)) +
      range * 0.5
    )
  }
  for (const s of [-1, 1]) {
    const g = new T.PlaneGeometry(1, 1, 70, 575)
    const pos = g.attributes.position,
      colors = []
    for (let j = 0; j < pos.count; j++) {
      const dist = (pos.getX(j) + 0.5) ** 2 * 710
      const x = s * (99 + dist),
        z = pos.getY(j) * 2300 * s
      const y = slope(x, z)
      pos.setXYZ(j, x, y, z)
      const c = new T.Color(y < 3.1 ? 0xaa8965 : 0x244032).multiplyScalar(0.55 + rng() * 0.66)
      colors.push(...c.toArray())
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    const bank = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
    )
    bank.receiveShadow = true
    scene.add(bank)
  }
  const o = new T.Object3D()
  function forest(g: T.BufferGeometry, n: number) {
    const inst = new T.InstancedMesh(
      g,
      new T.MeshLambertMaterial({ side: T.DoubleSide, flatShading: true }),
      n
    )
    if (g instanceof T.IcosahedronGeometry) {
      inst.material.flatShading = false
      inst.material.onBeforeCompile = (s) => {
        s.vertexShader =
          'varying vec3 canopy; varying float elevation;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        canopy=(instanceMatrix*vec4(position,1.)).xyz;
        elevation=position.y;
        `
          )
        s.fragmentShader =
          `varying vec3 canopy; varying float elevation;
        float hashLeaf(vec3 p){
           p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
        }
        float leaf(vec3 p) {
           vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
           vec3 x=vec3(1.,0.,0.),y=x.yxz,z=x.yzx;
           return mix(mix(mix(hashLeaf(i),hashLeaf(i+x),f.x),mix(hashLeaf(i+y),hashLeaf(i+x+y),f.x),f.y),
             mix(mix(hashLeaf(i+z),hashLeaf(i+x+z),f.x),mix(hashLeaf(i+y+z),hashLeaf(i+x+y+z),f.x),f.y),f.z);
        }
        ` +
          s.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        float clump=.43*leaf(canopy*.67)+.34*leaf(canopy*2.3)+.23*leaf(canopy*6.44);
        float value=smoothstep(.23,.76,clump);
        if(clump<.325)discard;
        diffuseColor.rgb*=(.32+value*1.31)*(.77+elevation*.44);
        diffuseColor.rgb+=vec3(.067,.069,.018)*pow(value,5.);
        `
          )
      }
    }
    inst.receiveShadow = true
    scene.add(inst)
    let i = 0
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      col: number,
      tilt = 0
    ) => {
      o.position.set(x, y, z)
      o.rotation.set(0, rng() * 6.28, tilt)
      o.scale.set(w, h, d)
      o.updateMatrix()
      inst.setMatrixAt(i, o.matrix)
      inst.setColorAt(i++, new T.Color(col).multiplyScalar(0.61 + 0.7 * rng()))
    }
  }
  const crown = forest(new T.IcosahedronGeometry(1, 0), 35500)
  const rocks = forest(new T.DodecahedronGeometry(1, 0), 2500)
  const trees = forest(new T.CylinderGeometry(0.47, 0.86, 1, 5), 3000)
  const foliage = [0x172e28, 0x234534, 0x384a29, 0x56602c, 0x365438, 0x6e773b]
  for (let i = 0; i < 7100; i++) {
    const s = i % 2 ? 1 : -1,
      z = (rng() - 0.5) * 1780,
      x = s * (coast(z, s) + 6 + rng() ** 2 * 227)
    const h = 5 + rng() * 14,
      y = slope(x, z) + h * 0.54,
      r = 2.4 + rng() * 6.4,
      col = foliage[Math.floor(rng() * 6)]
    if (i < 3000) trees(x, y - h * 0.32, z, 0.47, h, 0.47, 0x453329, 0.08)
    for (let j = 0; j < 5; j++)
      crown(
        x + (rng() - 0.5) * r * 1.84,
        y + rng() * r,
        z + (rng() - 0.5) * r * 1.91,
        r * 0.89,
        r,
        r,
        col,
        rng()
      )
  }
  for (let i = 0; i < 2500; i++) {
    const s = i % 2 ? 1 : -1,
      z = rng() * 1240 - 590,
      x = s * (coast(z, s) + (rng() - 0.47) * 7),
      r = 0.55 + rng() * 1.67
    rocks(x, slope(x, z) - 0.63, z, r * 1.28, r * 0.83, r, 0x67533d, rng())
  }
  // Arched fronds are modelled as folded strips, grouped into single instanced palms.
  const strip: number[] = []
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4,
      spread = rng() * 0.34 + 0.7
    const pt = (i: number, s: number) => {
      const f = i / 9,
        d = f * spread,
        w = s * 0.09 * Math.sin(f * Math.PI)
      return [
        Math.cos(a) * d + Math.sin(a) * w,
        f * (0.3 + 0.056 * j) - 0.81 * f * f - 0.48 * Math.abs(w),
        Math.sin(a) * d - Math.cos(a) * w,
      ]
    }
    for (let i = 0; i < 9; i++)
      for (const k of [-1, 1])
        strip.push(
          ...pt(i, 0),
          ...pt(i, k),
          ...pt(i + 1, 0),
          ...pt(i, k),
          ...pt(i + 1, k),
          ...pt(i + 1, 0)
        )
  }
  const palm = new T.BufferGeometry()
  palm.setAttribute('position', new T.Float32BufferAttribute(strip, 3))
  palm.computeVertexNormals()
  const leaf = forest(palm, 382),
    trunk = forest(new T.CylinderGeometry(0.22, 0.32, 1, 6), 382)
  for (let i = 0; i < 382; i++) {
    const s = i % 2 ? 1 : -1,
      z = (rng() - 0.5) * 1290,
      x = s * (coast(z, s) + 1.9 + rng() ** 2 * 10)
    const y = slope(x, z),
      h = 6 + rng() * 17,
      w = 3 + rng() * 4
    trunk(x, y + h / 2, z, 1, h, 1, 0x634430)
    leaf(x, y + h, z, w, w, w, 0x526b24)
  }
}

export function valley(scene: T.Scene, texture: T.Texture) {
  scene.fog = new T.FogExp2(0xe2cdb3, 0.00199)
  texture.wrapS = T.RepeatWrapping
  const sky = new T.Mesh(
    new T.SphereGeometry(3000, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sun: { value: sun }, clouds: { value: texture } },
      vertexShader: `varying vec3 ray; void main(){
     ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
   }`,
      fragmentShader: `varying vec3 ray;uniform vec3 sun;uniform sampler2D clouds;void main(){
     vec3 d=normalize(ray);
     vec2 uv=vec2(atan(d.x,-d.z)/3.14159+.57,asin(d.y)*.87+.22);
     vec3 c=mix(texture2D(clouds,uv).rgb,texture2D(clouds,uv+vec2(.39,0.)).rgb,smoothstep(.36,.5,abs(fract(uv.x)-.5)));
     vec3 horizon=vec3(.73,.60,.46);
     c=mix(horizon,c,smoothstep(.008,.32,d.y));
     c=mix(c,vec3(.16,.35,.49),smoothstep(.26,.84,d.y));
     float r=length(d-sun);c+=vec3(1.,.66,.32)*(.58*exp(-5.*r)+.57*exp(-22.*r)+3.*(1.-smoothstep(.023,.026,r)));
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`,
    })
  )
  scene.add(sky, new T.HemisphereLight(0xfff4de, 0x637980, 1.47))
  const light = new T.DirectionalLight(0xffdfab, 3.1)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.normalBias = 0.031
  light.shadow.bias = -0.00012
  Object.assign(light.shadow.camera, {
    left: -137,
    right: 137,
    top: 137,
    bottom: -137,
    near: 2,
    far: 555,
  })
  light.shadow.camera.updateProjectionMatrix()
  scene.add(light, light.target)
  land(scene)
  const water = river(scene)
  return {
    update(t: number) {
      const { x, z } = track(t)
      light.target.position.set(x, 0, z)
      light.position.copy(light.target.position).addScaledVector(sun, 263)
      water.update(t)
    },
    dispose() {
      water.dispose()
      texture.dispose()
    },
  }
}
