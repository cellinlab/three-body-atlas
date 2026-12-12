import * as T from 'three'
import { randomSource } from '../../core/time.ts'

export function spectacle(loc: T.Vector3[], at: number[]) {
  const group = new T.Group()
  const uniforms = { time: { value: 0 }, pixels: { value: 0 }, probe: { value: 0 } }
  const random = randomSource(724)
  for (const kind of ['lamp', 'fire', 'spark']) {
    const pos: number[] = [],
      start: number[] = [],
      velocity: number[] = []
    loc.forEach((p, i) => {
      const n = kind === 'lamp' ? 4 : kind === 'fire' ? 1 : 17
      for (let j = 0; j < n; j++) {
        if (n === 4 && j < 2) pos.push(p.x + (j ? -0.095 : 0.095), p.y, p.z + 0.507)
        else if (n === 4) pos.push(p.x + (j === 2 ? 0.02 : -0.02), p.y + 0.012, p.z - 0.503)
        else pos.push(...p.toArray())
        start.push(Number.isFinite(at[i]) ? at[i] : 1000)
        const speed = 0.25 + random() * 3
        velocity.push(
          n === 4 ? Number(j > 1) : (random() - 0.5) * speed,
          (random() - 0.5) * speed,
          (random() - 0.5) * speed
        )
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('start', new T.Float32BufferAttribute(start, 1))
    geo.setAttribute('velocity', new T.Float32BufferAttribute(velocity, 3))
    const mat = new T.ShaderMaterial({
      uniforms,
      defines: { [kind.toUpperCase()]: 1 },
      vertexShader: vertex,
      fragmentShader: fragment,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    })
    const pts = new T.Points(geo, mat)
    pts.frustumCulled = false
    group.add(pts)
  }
  return { group, uniforms }
}
const vertex = `
  uniform float time,pixels,probe;
  attribute float start;
  attribute vec3 velocity;
  varying float age,seed,power;
  void main(){
    age=time-start;
    seed=fract(start*721.139);
    vec3 p=position;
    if(start>999.)p.z-=pow(max(0.,time-37.),2.)*.61;
    #ifdef SPARK
      p+=velocity*age;
    #endif
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    float scale=pixels*projectionMatrix[1][1]/(-2.*mv.z);
    #ifdef LAMP
      if(age>=0.){gl_Position=vec4(2.,0.,0.,1.);gl_PointSize=1.;return;}
      float bow=velocity.x;
      gl_PointSize=clamp(scale*mix(.58,.05,bow),3.,mix(144.,36.,bow));
      power=clamp(.4+scale*.01,.36,1.1)*mix(1.,.44,bow);
      if(probe>.5){
        gl_PointSize=clamp(scale*.26,10.,36.);
        power=1.32;
      }
    #else
      if(age<0. || age>9.) {gl_Position=vec4(2.,0.,0.,1.);gl_PointSize=1.;return;}
      #ifdef FIRE
        float radius=(.22+sqrt(age)*1.32)*(.58+seed*.78);
        gl_PointSize=clamp(scale*radius*2.5,2.,400.);
        power=exp(-age*.85)*(.5+seed*.6);
      #else
        gl_PointSize=clamp(scale*.032,1.,4.);
        power=exp(-age*.3);
      #endif
    #endif
  }
`
const fragment = `
  varying float age,seed,power;
  float hash(vec2 p){return fract(sin(dot(mod(p,289.),vec2(127.1,311.7)))*4375.5453);}
  float noise(vec2 x) {
    vec2 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);
  }
  void main(){
    vec2 p=gl_PointCoord-.5;
    float r=length(p);
    if(r>.5) discard;
    #ifdef FIRE
      float ang=atan(p.y,p.x);
      vec2 uv=p*11.+seed*65.-age*.29;
      float cloud=noise(uv)*.52+noise(uv*2.7)*.26+noise(uv*6.)*.14+noise(uv*14.)*.08;
      float core=max(0.,.89-3.*r+cloud-.43);
      float streak=pow(abs(cos(ang*9.+seed*42.+sin(ang*23.))),18.);
      float flash=exp(-age*3.0);
      float corona=exp(-abs(r-.28)*82.)*flash;
      vec3 c=vec3(1.,.19,.031)*(core*core*3.+.24*exp(-r*6.)+streak*exp(-r*13.)+corona*.43);
      c+=vec3(1.,.61,.23)*pow(core,5.)*5.;
      c+=vec3(1.,.92,.75)*flash*(2.8*exp(-r*r*60.)+exp(-abs(p.y)*315.)*.8);
      c+=vec3(.38,.18,.08)*.3*cloud*exp(-r*5.);
      gl_FragColor=vec4(c*power*(1.-smoothstep(.32,.5,r)),1.);
    #elif defined(LAMP)
      vec3 c=vec3(.15,.46,1.)*(.56*exp(-r*10.)+.48*exp(-abs(p.y)*125.-abs(p.x)*9.));
      c+=vec3(.65,.86,1.)*1.74*exp(-r*r*480.);
      gl_FragColor=vec4(c*power,1.);
    #else
      gl_FragColor=vec4(1.,.52,.21,power);
    #endif
  }
`
