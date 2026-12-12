import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { center, opening, radius, sunAxis } from './layout.ts'
import { noise } from '../flatland/space.ts'

// A continuously growing spherical cap gives the sheet two visible sides.
// Its boundary and every surface trace are fixed in object space.
const vertex = `
varying vec3 dir,world;
void main(){dir=normal;vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
const fragment = `
varying vec3 dir,world;
uniform float time,cap,closing;
uniform vec3 light;
uniform sampler2D stars;
${noise}

float box(vec2 d,vec2 extent){
  vec2 q=abs(d)-extent;
  return max(q.x,q.y);
}
float printLine(float d,float width,float aa){
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
// Adjacent signal bundles meet at 45-degree traces, islands of contacts
// and repeating chips. Derivatives keep the fine copper visible at distance.
vec3 board(vec2 p,float age){
  vec2 tile=floor(p), local=fract(p)-.5;
  float aa=max(.00025,length(fwidth(p))*.52);
  float id=hash(tile);
  if(id>.5)local=local.yx;
  if(id>.75)local.x=-local.x;
  vec2 a=abs(local);
  float bands=printLine(a.y-.48,.0045,aa)+printLine(a.y-.464,.002,aa);
  float lanes=printLine(a.x-.49,.004,aa)+printLine(a.x-.467,.002,aa);
  float bends=clamp(a.x-.13,0.,.14);
  float u=local.y+bends;
  float bus=printLine(fract(u*19.)-.5,.057,aa*19.)*(1.-smoothstep(.13,.16,abs(u)));
  float branch=printLine(fract(local.x*29.)-.5,.076,aa*29.)*smoothstep(.22,.266,local.y);
  float pad=length(vec2(a.x-.33,a.y-.32));
  float disk=printLine(pad-.048,.007,aa)+1.-smoothstep(.011,.022,pad);
  float chip=box(local-vec2(-.16,.235),vec2(.123,.117));
  float rim=printLine(chip,.005,aa)+printLine(chip+.018,.002,aa);
  float contacts=1.-smoothstep(.115,.23,length(fract(local*vec2(29.,26.))-.5));
  float pins=contacts*(1.-smoothstep(-.04,-.027,chip));
  float definition=1.-smoothstep(.017,.19,aa);
  float live=pow(.5+.5*sin(9.*local.x-6.*age+id*6.28),9.);
  float outline=(bands+lanes+rim+disk)*(.48+.52*id);
  float wiring=(bus+branch*.64+pins)*definition;
  float glow=(live+.23)*wiring;
  float wave=pow(.5+.5*cos((p.x+.34*p.y)*.46-age*2.4),19.);
  return (outline*vec3(.91,.64,.23)+wiring*vec3(.065,.48,.69)+vec3(.29,.91,1.)*glow)*
         (.48+.84*wave)*mix(.24,1.,definition)+vec3(.021,.084,.12)*id;
}

void main(){
  vec3 n=normalize(dir),v=normalize(cameraPosition-world);
  if(dot(n,vec3(-1.,0.,0.))<cap)discard;
  float rim=1.-abs(dot(n,v));
  vec3 reflection=reflect(-v,n);
  float day=max(0.,dot(n,light));
  vec2 map=vec2(atan(reflection.x,-reflection.z)/6.283185+.5,asin(clamp(reflection.y,-1.,1.))/3.141593+.5);
  vec3 sky=texture2D(stars,map).rgb;
  float longitude=atan(n.x,n.z)/6.283185+.5, latitude=asin(clamp(n.y,-1.,1.))/3.141593+.5;
  vec2 uv=vec2(longitude,latitude);
  vec3 film=.5+.5*cos(vec3(.6,2.5,4.7)+rim*12.+n.y*1.24+2.3*n.x+.14*time);
  vec3 color=vec3(.006,.028,.06)+(.14+.38*day)*film*(.53+.4*rim)+sky*.62;
  float burn=dot(-n,vec3(1.,0.,0.))-cap;
  float arc=exp(-abs(burn)*51.)+1.3*exp(-abs(burn)*473.);
  arc*=smoothstep(-1.,-.95,cap)*(1.-smoothstep(.992,1.,cap));
  color+=vec3(.7,.91,1.)*arc;
  color+=pow(max(0.,dot(reflection,light)),640.)*vec3(1.,.91,.67);
  float f=smoothstep(37.2,51.2,time)*2.32-1.16;
  float fill=smoothstep(-.118,.02,f-n.x);
  vec2 cell=uv*vec2(94.,47.);
  float stripe=exp(-abs(n.x-f)*30.);
  vec3 trace=board(cell,time)+.44*board(cell*.25,time*.44);
  color=mix(color,vec3(.005,.039,.079)+.38*sky+.36*color+trace,fill);
  color+=vec3(.06,.61,.77)*(stripe*.66+pow(rim,5.)*1.07);
  color+=vec3(.17,.59,1.)*pow(rim,15.);
  color+=vec3(1.,.73,.26)*(.11+.35*fill)*pow(.5+.5*sin(245.*n.y+time*3.),17.)*fill;
  float opacity=(.31+.57*smoothstep(30.,41.,time)+.3*pow(rim,2.)+.6*arc+stripe*.2)*(1.-closing);
  gl_FragColor=vec4(color,clamp(opacity,0.,1.));
}`
export function membrane(scene: T.Scene, stars: T.Texture) {
  const uniforms = {
    time: { value: 0 },
    cap: { value: 1 },
    closing: { value: 0 },
    stars: { value: stars },
    light: { value: sunAxis },
  }
  const cloth = new T.Mesh(
    new T.SphereGeometry(1, 192, 128),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
  )
  cloth.name = 'shell'
  cloth.renderOrder = 2
  scene.add(cloth)
  return (t: number) => {
    cloth.visible = t >= 30 && t < 66.8
    cloth.scale.setScalar(radius(t))
    cloth.position.copy(center(t))
    uniforms.time.value = t
    uniforms.cap.value = Math.cos(opening(t) * Math.PI)
    uniforms.closing.value = smooth(65.28, 66.78, t)
  }
}
