import * as T from 'three'
import { roads } from './roads'
import { randomSource } from '../../core/time.ts'
import { columns, rows } from './logic.ts'

export const sunDirection = new T.Vector3(-0.48, 0.27, -0.82).normalize()
function skyDome(dawn: T.Texture) {
  dawn.wrapS = T.MirroredRepeatWrapping
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dawn: { value: dawn }, sun: { value: sunDirection } },
    vertexShader: `varying vec3 d;
   void main(){
    d=position;
    vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=p.xyww;
   }`,
    fragmentShader: `
   uniform vec3 sun;
   uniform sampler2D dawn;
   varying vec3 d;
   void main(){
     vec3 ray=normalize(d);
     float az=atan(ray.x,-ray.z);
     float alt=asin(clamp(ray.y,-1.,1.));
     vec2 uv=vec2(az/3.141593+.49,.196+alt*.964+cameraPosition.y*.000043);
     vec3 c=texture2D(dawn,uv).rgb;
     c=mix(c,vec3(.10,.16,.24),smoothstep(.65,1.31,alt));
     float g=length(ray-sun);
     float cool=smoothstep(.46,1.76,g);
     c=mix(c,c.bgr*vec3(.82,.88,.96),.55*cool);
     c*=1.-.21*cool;
     c+=vec3(1.,.60,.25)*(.12*exp(-g*2.)+.37*exp(-g*14.)+.58*exp(-g*35.));
     c=mix(c,vec3(1.,1.,.97),1.-smoothstep(.014,.015,g));
     c=mix(vec3(.863,.674,.502),c,smoothstep(.009,.113,alt+cameraPosition.y*.000049));
     gl_FragColor=vec4(c,1.);
   }`,
  })
  const box = new T.Mesh(new T.BoxGeometry(2, 2, 2), material)
  box.frustumCulled = false
  box.renderOrder = -200
  return box
}

// Every texel stores one real gate. Mip levels average increasing areas
// instead of aliasing rows of subpixel flags into moiré stripes.
function paradeGround(loess: T.Texture, bits: Uint8Array) {
  const map = new T.DataTexture(bits, columns, rows, T.RedFormat)
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.NearestFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  loess.wrapS = loess.wrapT = T.RepeatWrapping
  loess.anisotropy = 8
  loess.colorSpace = T.SRGBColorSpace
  const uniforms = { signals: { value: map }, elapsed: { value: 0 } }
  const material = new T.MeshStandardMaterial({
    map: loess,
    roughness: 0.98,
    bumpMap: loess,
    bumpScale: 0.026,
  })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader =
      'varying vec3 place;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n place=position;')
    s.fragmentShader =
      `
     varying vec3 place;
     uniform sampler2D signals;
     uniform float elapsed;
     float rect(float x,float edge,float aa){
       return 1.-smoothstep(edge-aa,edge+aa,abs(x));
     }
   ` +
      roads +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec2 p=place.xz;
    vec2 raw=vec2((abs(p.x)-48.)/59.04,(p.y+3000.)/60.);
    vec2 cell=fract(raw)-.5;
    vec2 footprint=max(fwidth(raw),vec2(.0003));
    float d=length(cameraPosition-place);
    vec2 offset=(cameraPosition.xz-p)/max(5.,cameraPosition.y)*smoothstep(.04,.21,cameraPosition.y/d);
    vec2 flagPoint=p+offset*2.49;
    vec2 span=vec2(59.04,60.);
    vec2 stepSize=vec2(2.16,1.4);
    vec2 blocks=(vec2(abs(flagPoint.x),flagPoint.y)+vec2(-48.,3000.))/span;
    vec2 local=(fract(blocks)*span-vec2(2.52,2.));
    // The aisles at the edge of each block contain no gates. Reverse
    // the distance from the central road on the west half of the field.
    vec2 gate=clamp(local/stepSize,vec2(.5),vec2(24.5,39.5));
    vec2 cellId=floor(blocks)*vec2(25.,40.)+gate;
    vec2 address=vec2(1250.+sign(flagPoint.x)*cellId.x,cellId.y);
    vec2 density=stepSize*vec2(2500.,4000.);
    float value=textureGrad(signals,address/vec2(2500.,4000.),dFdx(flagPoint)/density,dFdy(flagPoint)/density).r*(255./247.);
    vec3 dirt=texture2D(map,vMapUv).rgb;
    vec3 stain=texture2D(map,p*.012+vec2(.34,.15)).rgb;
    vec3 valley=texture2D(map,p*.00046).rgb;
    float factor=.71+.42*stain.r+.42*valley.g;
    dirt*=factor*vec3(.91,.84,.84);
    float road=abs(abs(p.x)-29.);
    float tracks=rect(road,4.9,.16);
    dirt*=1.+.24*tracks-.27*rect(road,2.5,.9)+.13*rect(road,1.75,.15);
    dirt*=1.-.18*rect(abs(road-1.15),.11,.045);
    float inside=step(0.,raw.x)*step(raw.x,50.)*step(0.,raw.y)*step(raw.y,100.);
    float parade=inside*rect(cell.x,.459,footprint.x*.65)*rect(cell.y,.468,footprint.y*.65);
    vec2 first=floor(blocks)*span+vec2(50.52+2.16*(floor(gate.x)+.5),-2997.3);
    float progress=elapsed-9.-length(vec3(first.x*sign(flagPoint.x)+4.4,13.4,first.y+5.748))/340.-floor(gate.y)*1.19;
    float standby=mod(floor(address.x/25.)+floor(blocks.y),2.);
    float flag=mix(standby,value,smoothstep(.08,.91,progress));
    float wide=smoothstep(96.,184.,d);
    float close=1.-smoothstep(95.,262.,d);
    float pulse=exp(-abs(progress)*1.37);
    float wave=.61+.28*valley.r+.15*stain.r;
    float lane=rect(abs(cell.x)-.402,.005,footprint.x*.32);
    vec3 crowd=mix(vec3(.18,.135,.096),vec3(.022,.016,.015),flag);
    crowd*=wave*(.74+.42*dirt.r);
    crowd+=vec3(.14,.11,.086)*pulse;
    crowd+=vec3(.066,.023,.003)*lane;
    // At view distances where individual flags span only a few pixels, sample
    // the gate below the ray at shoulder height. Resolve three crests per cell,
    // with the cloth a little above the rows, and filter subpixel groups.
    vec2 bodyLocal=local-offset*vec2(sign(p.x),1.)*.88;
    vec2 xy=mod(bodyLocal,stepSize)-stepSize*.5;

    vec2 f=vec2(abs(xy.x)-.54,xy.y+.35);
    vec2 r=xy-vec2(0.,.35);
    float head=min(length(f),length(r));
    float s=clamp(length(fwidth(p))*.35,.022,.36);
    float light=1.-smoothstep(.11-s,.23+s,head);
    float body=1.-smoothstep(.19-s,.35+s,head);
    vec2 uvFlag=mod(local+vec2(-.33*sign(p.x),.18),stepSize)-stepSize*.5;
    uvFlag.x*=sign(p.x);
    float inputCloth=length(vec2(abs(uvFlag.x)-.54,uvFlag.y+.35));
    float outputCloth=length(uvFlag-vec2(0.,.35));
    float cloth=min(inputCloth,outputCloth);
    int role=outputCloth<inputCloth?2:(uvFlag.x<0.?0:1);
    int bits=int(texelFetch(signals,ivec2(clamp(address,vec2(0.),vec2(2499.,3999.))),0).r*255.+.5);
    float raised=mix(standby,float((bits>>(2-role))&1),smoothstep(0.,.40,progress-(role==2?.65:float(role)*.055)));
    float white=(1.-smoothstep(.14-s,.24+s,cloth))*(1.-mix(raised,flag,smoothstep(.05,.21,s)));
    float distinctHeads=smoothstep(.04,.24,cameraPosition.y/d)*(1.-smoothstep(450.,1460.,d));
    float fleck=fract(sin(dot(floor(local/stepSize),vec2(4.35,88.5)))*2176.);
    vec3 individuals=vec3(.076,.038,.022)*(1.-body*.91)+vec3(.019,.014,.013)*light+vec3(.48,.39,.28)*white;
    crowd=mix(crowd,individuals*(.75+fleck*.5),distinctHeads*.93);
    // Darken the trampled earth under the close formations. The plateau
    // outside the six kilometre square remains uncovered.
    dirt*=1.-parade*(.58*close+.22);
    dirt=mix(dirt,crowd,parade*wide);
    float trench=smoothstep(350.,1180.,d);
    float district=rect((fract(raw.x/5.)-.5)*5.,2.444,footprint.x*.7)
      *rect((fract(raw.y/5.)-.5)*5.,2.444,footprint.y*.7);
    float grid=rect(fract(raw.x/10.)-.5,.478,footprint.x*.1)*rect(fract(raw.y/10.)-.5,.48,footprint.y*.1);
    dirt=mix(dirt,dirt*.55,inside*trench*district*.64);
    dirt*=1.-.45*trench*inside*grid;
    dirt*=.64+.64*texture2D(map,p*.000118+.33).r;
    dirt*=1.-.45*rect(abs(abs(p.x)-16.5),.35,1.6)*rect(p.y,18.,2.);
    diffuseColor.rgb*=plains(dirt,p,map,flag,pulse,valley.r);
   `
      )
  }
  const geo = new T.PlaneGeometry(48000, 48000, 320, 320).rotateX(-Math.PI / 2)
  const vertex = geo.attributes.position
  for (let i = 0; i < vertex.count; i++) {
    const x = vertex.getX(i),
      z = vertex.getZ(i)
    const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 3150)
    const a = 0.5 + 0.5 * Math.sin(0.00087 * x + Math.sin(z * 0.003)) * Math.cos(0.0014 * z)
    vertex.setY(
      i,
      Math.min(1, edge / 16000) *
        (0.27 + a) *
        (0.45 + 0.55 * Math.pow(Math.sin(x * 0.0005 - 0.0006 * z), 2)) *
        212
    )
    geo.attributes.uv.setXY(i, x / 5, z / 5)
  }
  geo.computeVertexNormals()
  const ground = new T.Mesh(geo, material)
  ground.receiveShadow = true
  return { ground, uniforms, map }
}
function birds() {
  const random = randomSource(427)
  const geo = new T.BufferGeometry()
  const count = 74,
    pos = new Float32Array(count * 6 * 3)
  const flock = Array.from({ length: count }, () => [
    random() * 74,
    random() * 14,
    random() * 18,
    random() * 5,
    random() * 0.6,
  ])
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0x251e1c }))
  mesh.frustumCulled = false
  function update(t: number) {
    let k = 0
    for (const [a, b, c, phase, s] of flock) {
      const theta = t * 0.09 + phase * 0.34
      const x = -62 + a + Math.sin(theta) * 82,
        z = -130 + c + t * 2.7 + b * 3.4
      const y =
        29 + b + 0.14 * a + Math.sin(t + phase) * 1.4 + Math.min(1, Math.max(0, (t - 8) / 5)) * a * 0.28
      for (const side of [-1, 1]) {
        pos.set(
          [
            x + 0.24,
            y,
            z,
            x - 0.34,
            y - 0.02,
            z,
            x - 0.06,
            y + 0.39 * Math.sin(9 * t + phase),
            z + side * (0.45 + s),
          ],
          k
        )
        k += 9
      }
    }
    geo.attributes.position.needsUpdate = true
  }
  return { mesh, update }
}
function motes() {
  const geo = new T.BufferGeometry()
  const rng = randomSource(712)
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1800 * 3 }, () => rng()),
      3
    )
  )
  const time = { value: 0 }
  const mesh = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time },
      vertexShader: `uniform float time;
   varying float opacity;
   void main(){
     vec3 p=mod(position*vec3(44.,12.,44.)+vec3(time*.75,sin(time+position.x*99.)*.45,-.19*time)-cameraPosition,vec3(44.,12.,44.))-vec3(22.,6.,22.);
     gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
     gl_PointSize=clamp(18./max(1.,length(p)),1.,3.);
     opacity=.28*(1.-smoothstep(4.,17.,length(p)))*(.4+.6*sin(time+position.x*65.));
   }`,
      fragmentShader: `varying float opacity;void main(){gl_FragColor=vec4(1.,.75,.42,opacity*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));}`,
    })
  )
  mesh.frustumCulled = false
  return { mesh, time }
}
export function landscape(dawn: T.Texture, loess: T.Texture, bits: Uint8Array, scene: T.Scene) {
  const { ground, uniforms, map } = paradeGround(loess, bits)
  const sun = new T.DirectionalLight(0xffd4a1, 3.25)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00017
  sun.shadow.normalBias = 0.025
  sun.shadow.intensity = 0.94
  const bounce = new T.DirectionalLight(0xc3d9ff, 0.64)
  bounce.position.set(0.4, 0.68, 0.74)
  const ambient = new T.HemisphereLight(0xefe8e2, 0x957359, 1.1)
  const flock = birds(),
    dust = motes()
  const fog = (scene.fog = new T.FogExp2(0xdcac80, 0.0024))
  scene.add(sun, sun.target, ambient, bounce, skyDome(dawn), ground, flock.mesh, dust.mesh)
  function update(t: number, eye: T.Vector3, target: T.Vector3) {
    uniforms.elapsed.value = dust.time.value = t
    flock.update(t)
    dust.mesh.visible = eye.y < 70
    const distance = eye.distanceTo(target)
    const size = Math.max(18, Math.min(94, distance * 1.45))
    const center = sun.target.position.copy(target)
    center.lerp(eye, 0.57 * T.MathUtils.smoothstep(distance, 70, 110))
    center.y = Math.max(0, Math.min(20, center.y))
    sun.position.copy(center).addScaledVector(sunDirection, 190)
    sun.shadow.intensity = 0.94 * (1 - T.MathUtils.smoothstep(eye.y, 140, 265))
    sun.shadow.needsUpdate = eye.y < 265
    sun.shadow.autoUpdate = false
    Object.assign(sun.shadow.camera, {
      top: size,
      bottom: -size,
      left: -size,
      right: size,
      near: 1,
      far: 490,
    })
    sun.shadow.camera.updateProjectionMatrix()
    fog.density = 0.0034 / (1 + Math.max(0, eye.y - 7) * 0.008)
  }
  return {
    update,
    dispose() {
      map.dispose()
      loess.dispose()
      dawn.dispose()
      sun.shadow.dispose()
    },
  }
}
