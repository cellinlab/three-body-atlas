import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
import { find, state } from './layout.ts'
import { noise, turn } from './space.ts'

// Curved streamlines share the same world plane as the flattened planets.
// Coordinates stay attached to the sky when the viewer banks away from a shot.
export function paint(scene: T.Scene) {
  const age = { value: 0 }
  const canvas = new T.Mesh(
    new T.PlaneGeometry(130, 130),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      uniforms: { age },
      vertexShader: `varying vec2 p;void main(){p=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec2 p;
    uniform float age;
    ${noise}
    vec2 twist(vec2 v,vec2 center,float k,float radius){
      vec2 d=v-center;
      float a=k*exp(-dot(d,d)/(radius*radius));
      return mat2(cos(a),-sin(a),sin(a),cos(a))*d+center;
    }
    void main(){
      float cover=length(p-vec2(-26.,-8.))-(2.+age*2.04);
      if(cover>2.)discard;
      float s=smoothstep(1.,32.,age);
      vec2 q=twist(p,vec2(0.),5.8*s,22.);
      q=twist(q,vec2(24.,11.),4.2*s,12.);
      q=twist(q,vec2(-24.,-13.),3.6,9.);
      q=twist(q,vec2(-19.,8.),-2.9*s,12.);
      q=twist(q,vec2(18.,-15.),-3.1*s,11.);
      vec2 st=vec2(.15*q.x,.37*q.y+1.7*sin(q.x*.16))+age*.007;
      st.y+=.31*fbm(st)+.065*fbm(st*6.);
      float body=fbm(st*vec2(.31,2.1));
      float thread=fbm(st*vec2(.96,16.));
      float dry=valueNoise(st*vec2(3.,48.));
      vec3 ink=mix(vec3(.017,.043,.117),vec3(.145,.372,.55),smoothstep(.27,.91,body));
      float gold=smoothstep(.63,.89,thread);
      ink=mix(ink,vec3(.76,.55,.3),gold*.64);
      ink*=.36+.61*dry+.37*thread+.21*body;
      float life=1.-.73*smoothstep(67.,72.,age);
      float vignette=1.-smoothstep(24.,55.,length(p));
      float edge=exp(-abs(cover)*2.);
      gl_FragColor=vec4(ink*life+edge*vec3(.44,.78,.86),vignette*(1.-smoothstep(-.5,1.1,cover))*(.3+.64*s));
    }`,
    })
  )
  canvas.rotation.x = -Math.PI / 2
  canvas.position.y = -0.022
  canvas.renderOrder = -10
  scene.add(canvas)
  const random = randomSource(1989)
  const dust: number[] = []
  for (let i = 0; i < 46000; i++) dust.push(random() * turn, 8 + random() * 41, random())
  const grains = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(dust, 3)),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms: { age },
      vertexShader: `uniform float age;varying float strength;
    void main(){
      vec3 seed=position;
      float a=seed.x+.009*min(age,50.);
      float r=seed.y+.7*cos(a*5.+seed.y*.23);
      vec2 p=r*vec2(cos(a),sin(a)*.79);
      float dist=length(p-vec2(-26.,-8.));
      float y=.056+(1.-smoothstep(14.+dist*.59,29.+dist*.59,age))*(3.+seed.z*seed.z*7.);
      vec4 v=modelViewMatrix*vec4(p.x,y,p.y,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(.26+22.*seed.z/max(.1,-v.z),.8,3.6);
      strength=(.24+.44*seed.z)*(1.-.8*smoothstep(67.,72.,age));
    }`,
      fragmentShader: `varying float strength;void main(){gl_FragColor=vec4(.98,.8,.5,strength*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));}`,
    })
  )
  grains.frustumCulled = false
  scene.add(grains)
  return (t: number) => (age.value = t)
}

// Each crystal has six repeated arms; every branch is a separate segment.
// Individual snowflakes grow from thin plumes beyond the edge of the ocean.
export function frost(scene: T.Scene) {
  const earth = find('earth')!,
    random = randomSource(55),
    coords: number[] = [],
    colors: number[] = []
  for (let i = 0; i < 226; i++) {
    const a = (turn * (i + random())) / 226,
      r = 4.14 + random() ** 2 * 2.76
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const size = (0.044 + 0.46 * random() ** 4) * Math.min(1, (r - 4.02) * 1.4)
    const brightness = 0.4 + random() * 0.53
    function line(ax: number, az: number, bx: number, bz: number, n: number) {
      coords.push(ax, 0, az, bx, 0, bz)
      for (let k = 0; k < 2; k++) colors.push(n * 0.4, n * 0.92, n)
    }
    line((x * 4) / r, (z * 4) / r, x, z, 0.17)
    for (let j = 0; j < 6; j++) {
      const theta = a + (turn * j) / 6,
        dx = size * Math.cos(theta),
        dz = size * Math.sin(theta)
      line(x, z, x + dx, z + dz, brightness)
      for (const s of [-1, 1]) {
        const bx = Math.cos(theta + (s * turn) / 6),
          bz = Math.sin(theta + (s * turn) / 6)
        for (const q of [0.37, 0.54, 0.75]) {
          const u = x + q * dx,
            v = z + q * dz,
            len = (1 - q) * 0.61 * size
          line(u, v, u + bx * len, v + bz * len, brightness * 0.75)
        }
        line(x + 0.34 * dx, z + 0.34 * dz, x + 0.34 * bx * size, z + 0.34 * bz * size, 0.26)
      }
    }
  }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const crystals = new T.LineSegments(
    geo,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  crystals.position.set(earth.x, 0.006, earth.z)
  scene.add(crystals)
  return (t: number) => {
    const f = smooth(28, 36, t)
    crystals.visible = f > 0
    crystals.scale.setScalar(0.61 + 0.39 * f)
    crystals.material.opacity = f * (1 - 0.86 * smooth(65, 72, t))
  }
}

// Hundreds of fine arches coil outward, following the advancing solar rim.
export function plumes(scene: T.Scene) {
  const random = randomSource(421),
    vertices: number[] = [],
    sun = find('sun')!
  for (let i = 0; i < 113; i++) {
    const opening = 0.023 + 0.168 * random() ** 2
    const amplitude = 0.028 + random() ** 3 * 0.29
    const a = turn * random()
    for (let strand = 0; strand < 24; strand++) {
      const side = (strand - 12) * 0.0014
      for (let j = 0; j < 28; j++) {
        for (const u of [j / 28, (j + 1) / 28]) {
          const r = 0.982 + side + amplitude * Math.sin(u * Math.PI)
          const theta = a + opening * (u + 0.16 * Math.sin(u * turn)) + side * 0.91
          vertices.push(theta, r, random())
        }
      }
    }
  }
  const uniforms = { r: { value: 1 }, age: { value: 0 } }
  const web = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(vertices, 3)),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `uniform float r,age;varying float power;
    void main(){
      float a=position.x+.012*age;
      float d=position.y+(.009+.006*position.z)*sin(21.*a+age)+.005*position.z;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(r*d*cos(a),.006,r*d*sin(a),1.);
      power=(.05+.16*position.z)*(.29+.71*abs(sin(13.*a+age*.44)))*(1.-smoothstep(65.,71.,age))*smoothstep(40.,44.,age);
    }`,
      fragmentShader: `varying float power;void main(){gl_FragColor=vec4(1.,.47,.076,power);}`,
    })
  )
  web.frustumCulled = false
  scene.add(web)
  return (t: number) => {
    web.visible = t > 40 && t < 71
    uniforms.r.value = 2.13 * sun.radius * Math.sqrt(state(sun, t))
    uniforms.age.value = t
  }
}
