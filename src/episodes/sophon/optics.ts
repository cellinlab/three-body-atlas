import * as T from 'three'
import { smooth, randomSource } from '../../core/time.ts'
import { flare, noise, turn, V } from '../flatland/space.ts'
import { eyeRadius, irisOrigin, mirrors, planetRadius, sunAxis } from './layout.ts'

const surface = `
varying vec3 normalAt,worldPos;
void main(){
  normalAt=normalize(mat3(modelMatrix)*normal);
  vec4 w=modelMatrix*vec4(position,1.);
  worldPos=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`

const planet = `
uniform vec3 sun;
uniform sampler2D stone;
uniform float age;
${noise}
vec2 latitude(vec3 d){return vec2(atan(d.z,d.x)/6.283185+.5,asin(clamp(d.y,-1.,1.))/3.141593+.5);}
vec3 surfaceLight(vec3 n,vec3 eye){
  vec2 uv=latitude(n)+vec2(age*.0006,0.);
  vec3 sand=texture2D(stone,uv*4.).rgb;
  float land=fbm(uv*11.+3.4*sand.r);
  float salt=fbm(uv*43.+land*2.);
  vec3 rock=mix(vec3(.046,.089,.105),vec3(.53,.34,.205),smoothstep(.34,.59,land));
  rock=mix(rock,vec3(.82,.71,.46),smoothstep(.59,.84,salt))*(.68+.51*sand.g);
  float wind=fbm(uv*vec2(16.,39.)+age*.004+vec2(1.7*salt,.57*sin(31.*uv.x)));
  float d=dot(n,sun);
  float air=pow(1.-max(0.,dot(n,eye)),3.7);
  float daylight=smoothstep(-.29,.14,d);
  vec3 col=mix(rock,vec3(.83,.89,.88),.74*smoothstep(.62,.79,wind));
  col*=.079+daylight*(.45+.75*max(0.,d));
  vec2 cities=uv*vec2(2412.,1206.);
  float lights=smoothstep(.67,.78,salt)*step(.48,hash(floor(cities)))*smoothstep(.32,.61,land);
  col+=vec3(1.,.51,.19)*lights*(1.-daylight);
  col+=vec3(.11,.48,.72)*(.071+.89*air)*(.24+daylight);
  col+=vec3(.9,.38,.08)*.32*exp(-abs(d)*8.)*(.24+air);
  return col;
}`
const world = `varying vec3 normalAt,worldPos;
${planet}
void main(){gl_FragColor=vec4(surfaceLight(normalize(normalAt),normalize(cameraPosition-worldPos)),1.);}`

const lookingGlass = `varying vec3 normalAt,worldPos;
uniform sampler2D galaxy;
uniform float iris;
${planet}
void main(){
  vec3 view=normalize(cameraPosition-worldPos),n=normalize(normalAt);
  vec3 d=reflect(-view,n);
  float brightness=1.-clamp(dot(d,sun),-1.,1.);
  float rim=1.-max(0.,dot(n,view));
  vec3 mirror=texture2D(galaxy,latitude(d)).rgb*1.54+.033;
  float b=dot(worldPos,d);
  float h=b*b-dot(worldPos,worldPos)+100.;
  if(h>0.&&b<0.){
    vec3 w=worldPos+d*(-b-sqrt(h));
    mirror=surfaceLight(normalize(w),-d);
  }
  mirror+=vec3(1.,.67,.26)*(.023/(.008+brightness)+1.-smoothstep(.002,.004,brightness));
  mirror+=vec3(.36,.79,1.)*(pow(rim,2.)*.57+.71*pow(rim,12.));
  if(iris<.001){gl_FragColor=vec4(mirror,1.);return;}
  float r=length(n.xy),a=atan(n.y,n.x);
  vec2 dir=n.xy/max(.0001,r);
  float vein=fbm(21.*dir+age*.16+vec2(r*7.,sin(9.*a+age*.5)));
  float fibers=fbm(vec2(284.*a+4.*vein,6.*r+.1*age));
  vec3 col=mix(vec3(.058,.23,.41),vec3(.41,.97,.89),smoothstep(.19,.79,fibers));
  col=mix(col,vec3(.96,.64,.25),smoothstep(.52,.86,vein)*(1.-smoothstep(.41,.73,r)));
  col*=.45+vein*.61;
  col+=vec3(.94,.4,.03)*.81*exp(-12.*abs(r-.324));
  col*=smoothstep(.297,.315,r);
  col*=1.-smoothstep(.67,.756,r);
  col+=vec3(.96,.73,.42)*exp(-abs(r-.719)*182.);
  col+=mix(vec3(.08,.21,.38),vec3(.55,.86,.98),vein)*(smoothstep(.73,.85,r)+pow(r,24.)*.33);
  col+=vec3(1.,.84,.56)*(1.-smoothstep(.042,.047,length(n.xy-vec2(-.084,.086))));
  vec3 image=mix(mirror,col+.38*mirror,iris*smoothstep(.02,.4,n.z));
  gl_FragColor=vec4(image,1.);
}`
export function optics(scene: T.Scene, galaxy: T.Texture, stone: T.Texture) {
  const age = { value: 0 },
    sun = { value: sunAxis }
  const basis = { age, sun, stone: { value: stone }, galaxy: { value: galaxy } }
  const globe = new T.Mesh(
    new T.SphereGeometry(planetRadius, 128, 88),
    new T.ShaderMaterial({ vertexShader: surface, fragmentShader: world, uniforms: basis })
  )
  globe.name = 'world'
  scene.add(globe)
  const glass = (value: number) =>
    new T.ShaderMaterial({
      vertexShader: surface,
      fragmentShader: lookingGlass,
      uniforms: { ...basis, iris: { value } },
    })
  const seeing = glass(1),
    mirror = glass(0)
  const eye = new T.Mesh(new T.SphereGeometry(1, 120, 84), seeing)
  eye.name = 'eye'
  eye.position.copy(irisOrigin)
  scene.add(eye)
  const random = randomSource(344)
  const geometry = new T.SphereGeometry(1, 32, 20)
  const fragments = Array.from({ length: 66 }, () => {
    const a = turn * random(),
      r = 7 + random() * 24
    const start = V(Math.cos(a) * r, Math.sin(a) * 0.73 * r, random() * 13 - 4)
    const mesh = new T.Mesh(geometry, seeing)
    mesh.name = 'eye'
    scene.add(mesh)
    return { mesh, start, scale: 0.27 + random() ** 2 * 1.39, delay: random() }
  })
  const pairs = Array.from({ length: 4 }, (_, i) => {
    const mesh = new T.Mesh(eye.geometry, mirror)
    mesh.name = 'orb' + i
    scene.add(mesh)
    return mesh
  })
  const lamp = new T.Mesh(
    new T.SphereGeometry(12, 48, 24),
    new T.MeshBasicMaterial({ color: 0xfffbd8 })
  )
  lamp.position.copy(sunAxis).multiplyScalar(226)
  const glow = flare(0xffc38a, 2.15, 88, true)
  glow.position.copy(lamp.position)
  scene.add(glow, lamp)
  return (t: number) => {
    age.value = t
    seeing.uniforms.iris.value = 1 - smooth(22.9, 26.31, t)
    eye.visible = t > 15.7 && t < 29.91
    eye.scale.setScalar(eyeRadius(t))
    for (const f of fragments) {
      const s =
        smooth(14.6 + f.delay, 16 + f.delay, t) * (1 - smooth(16.3 + f.delay, 20.4 + f.delay, t))
      f.mesh.visible = s > 0.002
      f.mesh.position
        .copy(irisOrigin)
        .addScaledVector(f.start, 1 - smooth(16.4 + f.delay, 20 + f.delay, t))
      f.mesh.scale.setScalar(Math.max(0.0001, f.scale * s))
    }
    pairs.forEach((o, i) => {
      o.visible = t >= 65.3
      o.position.copy(mirrors(i, t))
      o.scale.setScalar(0.79 * smooth(65.3, 66.8, t))
    })
  }
}
