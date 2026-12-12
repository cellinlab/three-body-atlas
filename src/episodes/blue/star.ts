import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
import { place, mesh, sky, noise, v } from '../universe-647/craft.ts'

export function core() {
  return v(0, -143, 0)
}
const light = v(-0.76, 0.6, 0.32).normalize()
const atmosphere = `
varying vec3 dir;
uniform sampler2D cosmos;
uniform float time;
${noise}
void main(){
 vec3 ray=normalize(dir);
 vec2 uv=vec2(atan(ray.x,-ray.z)*.159155+.5,asin(clamp(ray.y,-1.,1.))*.31831+.5);
 vec3 c=texture2D(cosmos,uv).rgb;
 c*=vec3(.58,.68,.92);
 float r=length(normalize(vec3(-.76,.6,.32))-ray);
 c+=vec3(1.,.6,.31)*(exp(-2.96*r)*.54+exp(-12.*r)+.98-smoothstep(.035,.037,r));
 if(time>=29.){
   float night=smoothstep(34.,56.,time);
   float h=clamp(ray.y,0.,1.);
   vec3 sun=normalize(vec3(-.33,.43,-1.));
   float a=length(sun-ray);
   float fog=fbm(ray.xz/(.13+h)*2.+time*.007);
   vec3 dawn=mix(vec3(1.,.62,.31),vec3(.28,.16,.43),h)+.15*fog;
   dawn+=vec3(1.,.53,.1)*(exp(-a*3.)+1.-smoothstep(.05,.058,a));
   vec3 dark=mix(vec3(.34,.21,.37),vec3(.043,.049,.13),smoothstep(.02,.64,h));
   c=mix(dawn,dark+c*.69,night);
 }
 gl_FragColor=vec4(c,1.);
}`
const surface = `
uniform sampler2D relief;
uniform float time;
varying vec3 norm,look,atlas;
float n(vec3 p) {
 vec3 n=abs(normalize(atlas));
 n=n*n*n;
 vec3 w=n/(n.x+n.y+n.z);
 return dot(w,vec3(texture2D(relief,p.yz).r,texture2D(relief,p.zx).r,texture2D(relief,p.xy).r));
}
float fb(vec3 p) {
 return .48*n(p)+.27*n(p*2.17)+.142*n(p*4.81)+.077*n(p*10.4)+.042*n(p*23.2);
}
void main(){
 vec3 N=normalize(norm);
 vec3 view=normalize(look);
 vec3 k=normalize(vec3(-.76,.6,.32));
 float s=dot(N,k);
 float phase=smoothstep(18.,28.,time);
 vec3 p=normalize(atlas);
 float lat=abs(N.y);
 float drift=time*.0019+phase*.38;
 vec3 q=p*.032;
 float base=fb(q);
 float ridge=fb(q*4.+vec3(base*.014));
 float map=base*.74+ridge*.26;
 float shelf=smoothstep(.43,.463,map);
 float ice=smoothstep(.49,.75,lat+ridge*.35+map*.18-.24);
 vec3 land=mix(vec3(.023,.121,.34),vec3(.24,.04,.22),phase);
 land=mix(land,mix(vec3(.014,.47,.79),vec3(.61,.155,.44),phase),smoothstep(.38,.65,ridge));
 vec3 ocean=mix(vec3(.53,.405,.21),vec3(.98,.89,.71),smoothstep(.29,.466,map));
 vec3 col=mix(ocean,land,shelf);
 col=mix(col,vec3(.77,.89,.98),ice*(1.-phase));
 float h=fb(q*.77+vec3(drift,0.,0.));
 vec3 wind=vec3(cos(h*16.+p.y*9.),sin(h*10.+p.x*11.),cos(h*17.+p.z*9.));
 float plume=fb(q*2.2+wind*.002+vec3(drift,0.,0.));
 float cloud=smoothstep(.48,.77,plume*.76+h*.24);
 col*=.62+ridge*.73;
 col=mix(col,vec3(.96,.95,.91),cloud*cloud*.94);
 float fres=1.-max(0.,dot(N,view));
 vec3 day=mix(vec3(.97,.47,.22),vec3(.98,1.,1.),smoothstep(-.05,.54,s));
 col*=day*(.035+smoothstep(-.25,.62,s)*.96);
 col+=vec3(.11,.37,.68)*(.42*pow(fres,2.)+.91*pow(fres,7.))*smoothstep(-.61,.4,s);
 col+=vec3(.84,.56,.23)*pow(max(0.,dot(reflect(-view,N),k)),136.)*(1.-shelf);
 gl_FragColor=vec4(col,1.);
}`
function sea(g: T.Object3D, time: T.IUniform, relief: T.Texture) {
  const geo = new T.SphereGeometry(120, 240, 156)
  const vertexShader = `
 varying vec3 norm,look,atlas;
 void main(){
   atlas=normal;norm=mat3(modelMatrix)*normal;
   vec4 pos=modelMatrix*vec4(position,1.);
   look=cameraPosition-pos.xyz;
   gl_Position=projectionMatrix*viewMatrix*pos;
 }`
  const world = mesh(
    g,
    geo,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader: surface,
      uniforms: { time, relief: { value: relief } },
    }),
    core()
  )
  const haze = mesh(
    g,
    geo,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader: `
 varying vec3 norm,look;
 void main(){
  vec3 n=normalize(norm),lookAt=normalize(look);
  float sun=dot(n,normalize(vec3(-.76,.6,.32)));
  float a=abs(dot(n,lookAt));
  vec3 c=mix(vec3(.14,.46,.99),vec3(.91,.96,1.),smoothstep(.1,.27,a));
  gl_FragColor=vec4(c,smoothstep(.02,.285,a)*smoothstep(-.52,.49,sun));
 }`,
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
    }),
    core()
  )
  haze.scale.setScalar(1.035)
  world.castShadow = haze.castShadow = false
  return world
}
function constellations(scene: T.Scene, time: T.IUniform) {
  const r = randomSource(3906)
  const stars = 12700,
    sections = 14
  const attr = new Float32Array(stars * sections * 6)
  let k = 0
  for (let i = 0; i < stars; i++) {
    const y = r() * 2 - 1,
      a = 6.283 * r()
    for (let j = 0; j < sections; j++)
      for (const u of [j, j + 1]) {
        attr[k++] = y
        attr[k++] = a
        attr[k++] = u / sections
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(attr, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
 uniform float time;
 varying float glow,hue;
 void main(){
   float y=position.x,a=position.y,f=position.z;
   float brightness=fract(sin(a*443.+y)*2829.);
   float sweep=smoothstep(16.,23.,time)*(1.-smoothstep(24.,29.,time));
   float track=smoothstep(16.,20.,time)*2.+smoothstep(17.,29.,time)*6.;
   float width=.00092+.035*smoothstep(17.,21.,time);
   float angle=a+(track+f*(width+.57*sweep))*(.18+brightness*.82);
   vec3 p=vec3(cos(angle)*sqrt(1.-y*y),y,sin(angle)*sqrt(1.-y*y));
   p.xy=mat2(.82,.57236,-.57236,.82)*p.xy;
   glow=(1.-f*f)*(.068+.69*pow(brightness,8.));
   glow*=time<29.?1.:smoothstep(37.,54.,time)*smoothstep(.4,.75,p.y);
   hue=brightness;
   gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*p,1.)).xyww;
 }`,
    fragmentShader: `
 varying float glow,hue;
 void main(){gl_FragColor=vec4(mix(vec3(.48,.67,1.),vec3(1.,.93,.83),hue),glow);}
 `,
  })
  const lines = place(scene, new T.LineSegments(geo, mat))
  lines.frustumCulled = false
  lines.renderOrder = -98
}
export function orbit(scene: T.Scene, cosmos: T.Texture, relief: T.Texture) {
  const t = { value: 0 }
  relief.wrapS = relief.wrapT = T.RepeatWrapping
  relief.anisotropy = 4
  sky(scene, atmosphere, { time: t, cosmos: { value: cosmos } })
  const g = place(scene, new T.Group()),
    world = sea(g, t, relief)
  constellations(scene, t)
  const lightSource = place(
    scene,
    new T.DirectionalLight(0xffd1a3, 4.8),
    light.clone().multiplyScalar(250)
  )
  return {
    world,
    update(a: number) {
      t.value = a
      g.visible = lightSource.visible = a < 29
      const u = smooth(17, 29, a)
      world.rotation.set(0.14 + 0.35 * u, -0.2 + a * 0.046 + u * 6.34, 0.156)
    },
  }
}
