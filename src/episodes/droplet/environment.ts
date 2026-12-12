import * as T from 'three'
import { jupiter, radius } from './layout'

// The textures carry display-referred values. This shader grades in display
// space and writes to the default sRGB canvas without a second transfer curve.
export const env = /* glsl */ `
uniform sampler2D galaxy;
uniform sampler2D clouds;
uniform float seconds;
uniform float portrait,skyLight;
uniform vec3 jupiter,probeCenter;
uniform float radius;
const float pi = 3.14159265;
float sq(float x){return x*x;}
float bell(float d, float w){return exp(-sq(d/w));}
float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec2 sphereUV(vec3 v){
  return vec2(atan(v.x,-v.z)/(2.*pi)+.5,asin(clamp(v.y,-1.,1.))/pi+.5);
}
vec3 dust(vec3 d){
  vec3 v = d;
  v.xy=turn(-.155)*v.xy;
  v.yz=turn(.135)*v.yz;
  vec2 uv=sphereUV(v);
  vec2 cell=vec2((uv.x-.5)*5.+.57,(uv.y-.594)*4.4+.59);
  vec3 c=texture2D(galaxy,cell).rgb;
  float mask=(1.-smoothstep(.32,.5,abs(cell.y-.5)))*smoothstep(0.,.12,min(fract(cell.x),1.-fract(cell.x)));
  vec3 fine=texture2D(galaxy,uv*vec2(8.,6.)).rgb;
  fine=max(fine-.63,0.)*.54;
  c*=mask;
  return pow(c,vec3(1.07))*vec3(1.13,1.02,1.)+fine+vec3(.005,.008,.017);
}
// Subpixel stars are separate from the photographic dust, so the sky
// retains pinpoints at large resolutions and in darker directions.
vec3 stars(vec3 d){
  vec2 p=sphereUV(d)*vec2(1180.,590.);
  vec2 cell=floor(p);
  float h=hash(cell);
  vec2 delta=fract(p)-.2-.6*vec2(hash(cell+.13),hash(cell+2.34));
  float size=.018+.045*h;
  float aa=min(.075,length(fwidth(p))*.2);
  float f=bell(length(delta),size+aa)*(.095+.48*pow(h,12.))*smoothstep(.42,.87,h);
  f+=bell(length(delta),.22)*.08*pow(h,52.);
  return f*mix(vec3(1.,.79,.66),vec3(.68,.82,1.),hash(cell+.8));
}
vec3 planet(vec3 bg,vec3 d,vec3 eye) {
  vec3 offset=jupiter-eye;
  vec3 axis=normalize(offset);
  float bound=sqrt(max(0.,1.-sq(radius/length(offset))));
  float t=dot(d,axis);
  float edge = t-bound;
  float width = max(fwidth(edge),.00045);
  vec3 air = vec3(1.,.73,.54);
  vec3 c=bg + air*(.18*exp(-abs(edge)*100.)+.44*exp(-abs(edge)*600.));
  if(edge < -width) return c;
  float root=sqrt(max(0.,t*t-bound*bound));
  vec3 n=normalize(d*(t-root)-axis);
  vec3 texN=n;
  texN.xy=turn(-.24)*texN.xy;
  texN.yz=turn(.21)*texN.yz;
  vec2 uv=sphereUV(texN);
  uv.x+=.058;
  uv.x+=seconds*.00045;
  vec3 map=texture2D(clouds,uv).rgb;
  vec3 detail=texture2D(clouds,uv*vec2(3.,2.)+.4).rgb;
  vec3 filaments=texture2D(clouds,uv*vec2(8.,6.)+.36).rgb;
  map=map*(.625+detail*.67)*(.84+filaments*.335);
  float sun=max(0.,dot(n,normalize(vec3(-.67,.61,-.32))));
  float shade=smoothstep(-.15,.9,sun)*(.48+.52*exp(-max(edge,0.)*11.));
  vec3 ball=pow(map,vec3(1.3))*vec3(.89,.90,.99)*(.048+shade*1.2);
  ball+=air*(.22*exp(-root*16.)+.47*exp(-root*46.));
  return mix(c,ball,smoothstep(-width,width,edge)) * mix(1.,skyLight,smoothstep(-.025,.055,edge));
}
vec3 starlight(vec3 d) {
  vec3 sun=normalize(vec3(mix(-.42,-.10,portrait),mix(.066,.215,portrait),-1.));
  float len=length(d-sun);
  vec3 cold=vec3(.28,.52,1.);
  vec3 glow=vec3(.67,.78,1.)*(.13*exp(-len*15.)+.45*exp(-len*63.)+1.3*bell(len,.008));
  glow+=cold*bell(d.y-sun.y,.00078)*exp(-len*16.);
  glow+=vec3(.9,.94,1.)*bell(len,.0035)*1.7;
  float angle=atan(d.y-sun.y,d.x-sun.x);
  glow+=vec3(.62,.75,1.)*pow(abs(sin(4.*angle+.52)),16.)*.38*exp(-len*100.);
  return glow;
}
`

export function createSky(uniforms: ReturnType<typeof environmentUniforms>) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:
      env +
      `
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec3 c=planet(dust(d)*.77+stars(d)+starlight(d),d,cameraPosition);
        c+=(hash(gl_FragCoord.xy)-.5)*.012;
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const box = new T.Mesh(new T.BoxGeometry(2, 2, 2), mat)
  box.frustumCulled = false
  box.renderOrder = -100
  return box
}

export function environmentUniforms(galaxy: T.Texture, clouds: T.Texture) {
  for (const texture of [galaxy, clouds]) {
    texture.wrapS = T.RepeatWrapping
    texture.wrapT = T.MirroredRepeatWrapping
    texture.anisotropy = 4
  }
  return {
    galaxy: { value: galaxy },
    clouds: { value: clouds },
    seconds: { value: 0 },
    jupiter: { value: jupiter },
    radius: { value: radius },
    probeCenter: { value: new T.Vector3() },
    portrait: { value: 0 },
    skyLight: { value: 1 },
  }
}
