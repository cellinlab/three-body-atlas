import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { height, state, spread, type Body } from './layout.ts'
import { flare, noise, V } from './space.ts'

const vertexShader = `varying vec3 pos,w;
varying vec2 st;
void main(){pos=position;st=uv;w=(modelMatrix*vec4(position,1.)).xyz;
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`
const common = `
varying vec3 pos,w;
varying vec2 st;
uniform float age,progress,ember;
uniform sampler2D layer;
uniform vec3 hue,center,source;
${noise}
`
const skyBody =
  common +
  `
void main(){
  if(w.y<0.)discard;
  vec3 normal=normalize(w-center), eye=normalize(cameraPosition-w);
  float fringe=pow(max(0.,1.-dot(eye,normal)),3.6);
  vec3 l=normalize(source-w);
  float lit=dot(l,normal);
  vec3 base=texture2D(layer,st).rgb;
  vec3 col;
  #if BODY==0
    float scale=.91+.28*fbm(pos.xy*9.+age*.06);
    vec3 solar=texture2D(layer,.5+.382*pos.xy).rgb;
    float h=smoothstep(.01,.93,max(max(solar.g,solar.r),solar.b));
    col=(vec3(.84,.18,.02)+vec3(.31,.89,.48)*h)*scale+vec3(.16,.24,.14)*fringe;
  #else
    #if BODY==1 || BODY==2 || BODY==5
     float u=pos.y+.04*fbm(pos.xy*vec2(4.,19.)+age*.03);
     float density=fbm(vec2(8.*pos.z+u,74.*u));
     float jet=.7+.36*density+.1*sin(38.*u)+.048*sin(327.*u);
     base=hue*jet+.43*vec3(smoothstep(.82,1.,density));
     #if BODY==2
      base=mix(base,vec3(.56,.47,.33),smoothstep(.55,.9,abs(u))*.75);
     #endif
    #elif BODY==6
     base=hue*(.4+.66*fbm(39.*pos.xy)+.18*fbm(175.*pos.zy));
    #elif BODY==3
     base=pow(base,vec3(1.04))*vec3(.88,1.04,1.08);
     base+=vec3(.37,.42,.48)*pow(max(0.,dot(reflect(-l,normal),eye)),48.);
    #endif
    float daylight=smoothstep(-.19,.16,lit)*(.32+.67*max(lit,0.));
    col=base*(.093+daylight*ember);
    vec3 air=hue;
    #if BODY==3 || BODY==1
     air=vec3(.34,.73,1.);
    #endif
    col+=air*(.095+.75*fringe)*(.19+smoothstep(-.24,.28,lit))+.08*fringe;
  #endif
  col+=vec3(1.,.66,.36)*exp(-w.y*19.)*.87;
  gl_FragColor=vec4(col,1.);
}`
// The section grows with the square root of elapsed contact so equal time
// intervals deposit equal areas. Different compositional zones become visible
// as successively deeper strata arrive on the sheet.
const section =
  common +
  `
void main(){
  float edge=length(pos.xy);
  if(edge>1.)discard;
  vec2 p=pos.xy*sqrt(progress);
  float r=length(p), a=atan(p.y,p.x);
  vec2 n=p/max(.0001,r);
  float detail=fbm(vec2(r*35.,0.)+n*4.+.11*age);
  float fine=fbm(125.*p+2.*detail);
  float painted=r+.019*(detail-.5)+.006*(fine-.5);
  float grain=(.5+detail)*(.83+.28*fine)+.12*sin(painted*560.);
  float rings=fbm(vec2(painted*160.,17.));
  float light=max(0.,dot(n,normalize(vec2(-center.x+.01,center.z))));
  vec3 col;
  #if BODY==0
    float radiative=fbm(32.*p+vec2(.22*age,3.*detail));
    float cell=sin(a*86.+detail*4.+.31*age)*.48+.5;
    float vortices=sin(45.*length(vec2((cell-.5)*.05,r-.84))+.74*age);
    col=mix(vec3(.61,.056,.018),vec3(1.18,.52,.097),radiative*radiative*2.11);
    col=mix(col,vec3(1.05,.53+.28*vortices,.08)+.26*vec3(cell,rings,.12),smoothstep(.72,.76,painted));
    col*=.5+.54*grain+.26*rings;
    col+=vec3(.48,.87,.91)*(1.-smoothstep(.17,.34,painted)) +vec3(.7,.52,.08)*pow(r,12.);
    col*=mix(vec3(.37,.13,.12),vec3(1.),ember);
  #elif BODY==3
    col=mix(vec3(1.,.94,.57),vec3(.91,.39,.09),smoothstep(.21,.26,painted));
    col=mix(col,vec3(.57,.19,.084),smoothstep(.5,.57,painted));
    col=mix(col,vec3(.092,.24,.47),smoothstep(.74,.77,painted));
    col=mix(col,vec3(.34,.89,1.),smoothstep(.91,.955,painted));
    col*=grain*(.61+.79*rings);
  #elif BODY==1 || BODY==5
    col=mix(vec3(.045,.082,.18),vec3(.74,.91,.98),smoothstep(.34,.363,painted));
    col=mix(col,hue*vec3(.68,.82,1.),smoothstep(.69,.72,painted));
    col=mix(col,vec3(.41,.79,.98),smoothstep(.925,1.,painted));
    col*=(.53+.4*grain)*(.68+.68*rings);
  #else
    float fold=sin(55.*painted+2.*detail);
    col=mix(hue*.50,vec3(.98,.88,.66),clamp(.44+.89*(rings-.5)+.33*fold,0.,1.));
    col=mix(vec3(.15,.06,.035),col,smoothstep(.18,.205,painted));
    col*=grain;
  #endif
  #if BODY!=0
    col=col*(.42+.32*light+.41*rings);
    col+=vec3(1.,.79,.34)*light*pow(edge,42.)*ember;
    col*=.4+.6*ember;
  #endif
  float contact=pow(edge,53.);
  col+=vec3(1.,.73,.42)*contact*(.17+1.-smoothstep(.79,1.,progress));
  gl_FragColor=vec4(col,1.);
}`
const ringShader =
  common +
  `
void main(){
  vec2 d=w.xz-center.xz;
  float r=length(pos.xy);
  float lines=fbm(vec2(r*135.,7.));
  float thick=(.35+.49*lines)+.12*cos(503.*r);
  thick*=.15+.85*smoothstep(.02,.044,abs(r-1.84));
  thick*=.58+.42*smoothstep(.11,.15,abs(r-1.42));
  vec3 l=normalize(source-center);
  float shadow=length((w-center)-l*min(0.,dot(l,w-center)));
  float b=mix(.16,1.,smoothstep(3.1,3.4,shadow));
  if(w.y<0.)b=.97;
  gl_FragColor=vec4(mix(vec3(.43,.29,.24),vec3(.96,.86,.68),lines)*b*(.45+.55*ember),thick);
}`
export function body(scene: T.Scene, b: Body, map: T.Texture) {
  const center = V(b.x, 0, b.z),
    source = V(0, 11, 0)
  const hue = new T.Color(b.hue)
  const uniforms = {
    age: { value: 0 },
    progress: { value: 0 },
    ember: { value: 1 },
    layer: { value: map },
    hue: { value: hue },
    center: { value: center },
    source: { value: source },
  }
  const material = (fragmentShader: string) =>
    new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, defines: { BODY: b.kind } })
  const sphere = new T.Mesh(new T.SphereGeometry(1, 112, 64), material(skyBody))
  sphere.scale.setScalar(b.radius)
  const disc = new T.Mesh(new T.PlaneGeometry(2, 2), material(section))
  disc.material.side = T.DoubleSide
  disc.rotation.x = -Math.PI / 2
  disc.position.set(b.x, 0.001, b.z)
  scene.add(sphere, disc)

  const glow = flare(b.kind === 0 ? 0xffb568 : b.hue, 1, b.radius * 5, b.kind === 0)
  scene.add(glow)
  let ring: T.Mesh<T.RingGeometry, T.ShaderMaterial> | undefined
  if (b.kind === 2) {
    ring = new T.Mesh(new T.RingGeometry(1.25, 2.36, 256, 80), material(ringShader))
    ring.material.transparent = true
    ring.material.side = T.DoubleSide
    ring.material.vertexShader = vertexShader
      .replace('void main()', 'uniform float progress; void main()')
      .replace('gl_Position=', 'w.y=max(.004,w.y);gl_Position=')
    scene.add(ring)
  }
  sphere.name = disc.name = b.id
  if (ring) ring.name = 'saturn-ring'
  return {
    update(t: number, sunHeight: number) {
      const u = state(b, t)
      center.y = height(b, t)
      uniforms.age.value = t
      uniforms.progress.value = u
      uniforms.ember.value = 1 - smooth(66.7, 71.6, t)
      source.y = sunHeight
      sphere.visible = u < 1
      sphere.position.copy(center)
      sphere.rotation.y = (b.kind === 3 ? 2.32 : 0) + t * (b.kind === 3 ? 0.064 : 0.027)
      disc.visible = u > 0
      disc.scale.setScalar(Math.max(0.0001, spread(b, t)))
      glow.material.depthTest = u < 0.17
      glow.position.copy(center)
      glow.position.y = Math.max(0, center.y)
      glow.material.uniforms.level.value =
        (b.kind === 0 ? 1.21 : 0.32) * (1 - 0.83 * smooth(0.05, 0.48, u)) * uniforms.ember.value
      glow.scale.setScalar(b.radius * (b.kind === 0 ? 6 : 3.8) * (1 + 0.9 * u))
      if (ring) {
        ring.position.copy(center)
        ring.rotation.x = -Math.PI / 2 + 0.49 * (1 - u)
        ring.rotation.y = 0.1 * (1 - u)
        ring.scale.setScalar(b.radius * (1 + u * 0.75))
      }
    },
  }
}
