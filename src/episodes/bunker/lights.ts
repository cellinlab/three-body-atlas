import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
export function lamps(room: T.Group) {
  const uniforms = { night: { value: 0 } }
  const light = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `varying vec2 q;
    void main(){
       q=uv-.5;
       vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
       eye.xy+=position.xy;
       gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `varying vec2 q;uniform float night;
    void main(){
       float d=length(q);
       vec3 c=mix(vec3(1.,.52,.151),vec3(.31,.67,1.),smoothstep(.54,.91,night));
       float halo=exp(-d*10.)*.63+exp(-d*57.)*.95;
       float ray=exp(-abs(q.y)*380.-abs(q.x)*8.)*.49;
       float k=atan(q.y,q.x);
       float star=pow(abs(sin(k*3.+.28)),48.)*.63*exp(-d*21.);
       gl_FragColor=vec4(c,(halo+ray+star)*(1.-smoothstep(.35,.5,d))*(1.-.66*night));
    }`,
  })
  const dot = new T.MeshBasicMaterial({ color: 0xfffcda })
  for (const z of [-10, 0, 10]) {
    const globe = new T.Mesh(new T.SphereGeometry(0.164, 32, 24), dot)
    const glow = new T.Mesh(new T.PlaneGeometry(7.1, 7.1), light)
    globe.name = 'axis'
    globe.position.z = glow.position.z = z
    room.add(globe, glow)
  }
  const r = randomSource(2384)
  const geo = new T.BufferGeometry()
  const p = []
  for (let i = 0; i < 2360; i++) {
    const z = r() * 42 - 21,
      theta = 3 * z + 9 * r()
    const d = r() ** 2 * 0.91
    p.push(d * Math.cos(theta) + 0.17 * Math.sin(z * 2), d * Math.sin(theta) + Math.sin(z) * 0.15, z)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const cloud = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms,
      vertexShader: `varying float f;
   void main(){
     vec4 eye=modelViewMatrix*vec4(position,1.);
     f=smoothstep(.75,3.,-eye.z);
     gl_Position=projectionMatrix*eye;
     gl_PointSize=clamp(227./-eye.z,1.,222.);
   }`,
      fragmentShader: `uniform float night;varying float f;
   void main(){
     vec2 p=(gl_PointCoord-.5)*vec2(1.,1.62);
     gl_FragColor=vec4(mix(vec3(1.,.78,.55),vec3(.43,.72,.97),night),.032*f*exp(-dot(p,p)*16.));
   }`,
    })
  )
  room.add(cloud)
  const day = new T.Color(0xfff3bb),
    evening = new T.Color(0xffba66),
    luna = new T.Color(0xd5efff)
  return (t: number) => {
    const night = smooth(16, 29, t)
    uniforms.night.value = night
    dot.color.copy(day).lerp(evening, smooth(0, 0.56, night)).lerp(luna, smooth(0.58, 1, night))
    cloud.rotation.z = 0.041 * t
  }
}
