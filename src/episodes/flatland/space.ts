import * as T from 'three'
import type { Pose } from '../../core/free'
import { randomSource } from '../../core/time.ts'

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const turn = Math.PI * 2
export function orbit(
  target: T.Vector3,
  radius: number,
  bearing: number,
  altitude: number,
  aspect: number,
  fit = 1,
  lens = 39
): Pose {
  const h = Math.cos(altitude) * radius
  return {
    eye: V(h * Math.sin(bearing), radius * Math.sin(altitude), h * Math.cos(bearing))
      .add(target)
      .toArray(),
    target: target.toArray(),
    fov: (Math.atan(Math.tan((lens * Math.PI) / 360) * Math.max(1, fit / aspect)) * 360) / Math.PI,
  }
}

export function starlight(scene: T.Scene, texture: T.Texture, seed: number, exposure: number) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 36, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { starmap: { value: texture }, power: { value: exposure } },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader: `varying vec3 d;uniform sampler2D starmap;uniform float power;
    void main(){
      vec3 dir=normalize(d);vec2 uv=vec2(atan(dir.x,-dir.z)/6.283185+.5,asin(dir.y)/3.141593+.5);
      vec3 c=texture2D(starmap,uv).rgb;
      c=mix(c,texture2D(starmap,.5+vec2(dir.x,dir.y)*.34).rgb,smoothstep(.68,.96,dir.z));
      c=mix(c,texture2D(starmap,.5+.42*dir.xz).rgb,smoothstep(.81,.99,abs(dir.y)));
      gl_FragColor=vec4(c*power+vec3(.003,.008,.022),1.);
    }`,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -20
  scene.add(sky)
  const random = randomSource(seed),
    p = [],
    c = []
  for (let i = 0; i < 24000; i++) {
    const point = V().setFromSphericalCoords(1, Math.acos(2 * random() - 1), turn * random())
    p.push(...point.toArray())
    c.push(random(), random(), random() ** 7)
  }
  const stars = new T.Points(
    new T.BufferGeometry()
      .setAttribute('position', new T.Float32BufferAttribute(p, 3))
      .setAttribute('seed', new T.Float32BufferAttribute(c, 3)),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 seed;varying vec3 col;
    void main(){gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;gl_PointSize=1.+3.4*seed.z;
      col=mix(vec3(.58,.73,1.),vec3(1.,.81,.58),seed.x)*(.17+.5*seed.y+.24*seed.z);}`,
      fragmentShader: `varying vec3 col;void main(){gl_FragColor=vec4(col,exp(-dot(gl_PointCoord-.5,gl_PointCoord-.5)*15.));}`,
    })
  )
  stars.frustumCulled = false
  stars.renderOrder = -19
  scene.add(stars)
}

const flareVertex = `varying vec2 st;
void main(){st=position.xy;vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);
p.xy+=st*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}`
export function flare(color: number, amount: number, radius: number, streak = false) {
  const glow = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        tint: { value: new T.Color(color) },
        level: { value: amount },
        line: { value: streak ? 1 : 0 },
      },
      vertexShader: flareVertex,
      fragmentShader: `varying vec2 st;uniform vec3 tint; uniform float level,line;
    void main(){float r=length(st);
      float v=exp(-r*7.)+.16*exp(-r*3.)+line*.21*exp(-abs(st.y)*168.-abs(st.x)*2.);
      gl_FragColor=vec4(tint,level*v*(1.-smoothstep(.65,1.,r)));}`,
    })
  )
  glow.scale.setScalar(radius)
  glow.frustumCulled = false
  return glow
}

export const noise = `
float hash(vec2 x){
  vec3 a=fract(x.xyx*.1031);a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float valueNoise(vec2 st){
  vec2 i=floor(st),f=fract(st);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 v){
  float g=0.,a=.52;for(int i=0;i<4;i++){g+=a*valueNoise(v);v=mat2(1.76,-1.08,1.08,1.76)*v+8.31;a*=.54;}return g;
}`
