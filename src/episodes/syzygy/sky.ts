import * as T from 'three'
import { air, starPosition, stars, sunAxis } from './physics.ts'

const skyVertex = `
varying vec3 ray;
void main(){
 ray=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
}`

const skyFragment = `
varying vec3 ray;
uniform sampler2D clouds, galaxy;
uniform float density,age;
uniform vec3 sun;
void main(){
 vec3 d=normalize(ray);
 float alt=asin(d.y);
 float az=atan(d.x,-d.z);
 vec2 u=vec2(az/3.14159265+.42,alt*.84+.236);
 // Cover the two seams of the equirectangular backdrop with a second
 // projection. Approaching the pole also removes its pinched azimuth.
 vec3 g=texture2D(galaxy,vec2(az/6.283185+.43,alt/3.141593+.5)).rgb;
 vec3 back=texture2D(galaxy,vec2(.62,.37)+d.xy*vec2(.29,.4)).rgb;
 g=mix(g,back,smoothstep(.58,.88,d.z));
 g=mix(g,texture2D(galaxy,.25+d.xz*.22).rgb,smoothstep(.86,.997,abs(d.y)));
 vec3 dusk=texture2D(clouds,u).rgb;
 dusk=pow(dusk,vec3(1.35,1.46,1.58))*vec3(.86,.89,1.02);
 float high=smoothstep(.58,1.06,alt);
 dusk=mix(dusk,vec3(.075,.142,.24),high);
 vec3 night=vec3(.003,.008,.021)+g*vec3(.33,.39,.54);
 float h=max(.0,1.-smoothstep(.0,.21,alt));
 float up=smoothstep(.03,.2,alt);
 float gap=length(sun-d);
 float blue=smoothstep(8.,30.,age);
 vec3 grey=vec3(.96,.59,.34);
 vec3 view=mix(grey,dusk,up)*mix(.53,1.,.35+.65*exp(-gap));
 view=mix(view,vec3(.14,.26,.38)*(.82+.45*h),blue*.66);
 view+=vec3(1.,.54,.20)*(.14*exp(-1.8*gap)+.68*exp(-4.*gap)+.40*exp(-9.*gap));
 view+=vec3(.39,.25,.14)*h;
 view=mix(view,vec3(.35,.28,.25),1.-smoothstep(-.14,-.02,alt));
 gl_FragColor=vec4(mix(night,view,density),1.);
}`

// AIA irradiance is used here as detail and remapped to a cinematic palette.
// Orthographic maps project onto the two hemispheres of each stellar sphere.
// Local normals keep the features attached when the observer leaves the axis.
const starFragment = `
varying vec3 n,look;
uniform sampler2D image;
uniform vec3 base,hot;
uniform float fire,age;
void main(){
 vec3 N=normalize(n);
 float mu=max(.0,dot(normalize(look),N));
 vec2 uv=N.xy;
 float a=.008*age;
 uv=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;
 // Blend in the two cut planes near the equator of the projection.
 vec3 tex=texture2D(image,.5+.397*uv).rgb;
 vec3 polar=mix(texture2D(image,.5+.375*N.xz).rgb,texture2D(image,.5+.375*N.zy).rgb,smoothstep(.35,.68,abs(N.x)));
 tex=mix(polar,tex,smoothstep(.04,.47,abs(N.z)));
 float v=max(tex.r,max(tex.g,tex.b));
 float f=smoothstep(.04,.98,v);
 float spot=texture2D(image,.5+.228*vec2(uv.y,-uv.x)).r;
 float rim=pow(1.-mu,2.3);
 float bright=clamp(.035+.92*f+.105*spot,0.,1.);
 vec3 c=mix(base,hot,bright);
 c*=.82+.30*mu;
 c+=hot*(.11*pow(f,4.)+.43*rim);
 c=mix(c,vec3(1.12,1.01,.72),fire);
 gl_FragColor=vec4(c,1.);
}`

const haloFragment = `
varying vec2 v;
uniform sampler2D image;
uniform vec3 glow;
uniform float age,strength;
void main(){
 float r=length(v);
 vec2 axis=v/max(r,.0001);
 float a=age*.008;
 axis=mat2(cos(a),-sin(a),sin(a),cos(a))*axis;
 float outwards=max(.0,r-1.);
 // Sample the radial extension of the measured limb without the plate
 // corners, then taper the narrow corona into a wide scattering halo.
 vec3 sleeve=texture2D(image,.5+axis*(.398+.077*min(1.,outwards*2.))).rgb;
 float strand=max(sleeve.r,max(sleeve.g,sleeve.b));
 float rays=texture2D(image,.5+axis*(.368+.024*sin(age*.21+r*1.5))).r;
 float falloff=(.53*strand*exp(-outwards*3.)+.24*exp(-outwards*9.)+
     .103*exp(-outwards*1.28))*(1.-smoothstep(2.8,4.,r));
 falloff+=pow(rays,3.)*.26*exp(-outwards*2.);
 gl_FragColor=vec4(glow*falloff*strength,1.);
}`
const colors = [
  [
    [0.69, 0.13, 0.011],
    [1.31, 1.026, 0.65],
    [1, 0.53, 0.19],
  ],
  [
    [0.48, 0.024, 0.004],
    [1.16, 0.45, 0.09],
    [1, 0.2, 0.045],
  ],
  [
    [0.06, 0.23, 0.52],
    [0.79, 1.013, 1.22],
    [0.29, 0.66, 1],
  ],
]

export function firmament(scene: T.Scene, clouds: T.Texture, galaxy: T.Texture, plates: T.Texture[]) {
  const density = { value: 1 },
    age = { value: 0 },
    sun = { value: sunAxis(0) },
    fire = { value: 0.7 }
  clouds.wrapS = clouds.wrapT = T.MirroredRepeatWrapping
  galaxy.wrapS = T.RepeatWrapping
  const sky = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clouds: { value: clouds }, galaxy: { value: galaxy }, age, sun, density },
      vertexShader: skyVertex,
      fragmentShader: skyFragment,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -50
  scene.add(sky)
  const globes = stars.map(({ radius }, i) => {
    const [base, hot, glow] = colors[i].map((c) => ({ value: new T.Vector3(...c) }))
    const image = { value: plates[i] },
      strength = { value: 1 }
    const orb = new T.Mesh(
      new T.SphereGeometry(radius, 144, 88),
      new T.ShaderMaterial({
        uniforms: { image, base, hot, age, fire },
        vertexShader: `
 varying vec3 n,look;
 void main(){
 n=normal;
 look=(vec4(cameraPosition-modelMatrix[3].xyz,0.)*modelMatrix).xyz-position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
        fragmentShader: starFragment,
      })
    )
    const corona = new T.Mesh(
      new T.PlaneGeometry(8 * radius, 8 * radius),
      new T.ShaderMaterial({
        uniforms: { image, glow, age, strength },
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        vertexShader: `
 varying vec2 v;
 void main(){
 vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
 p.xy+=position.xy;
 gl_Position=projectionMatrix*p;
 v=8.*(uv-.5);
 }`,
        fragmentShader: haloFragment,
      })
    )
    corona.frustumCulled = false
    scene.add(orb, corona)
    return { orb, corona, strength }
  })
  function update(t: number, camera: T.Camera) {
    age.value = t
    sun.value.copy(sunAxis(t))
    density.value = air(t) * Math.exp(-Math.max(0, camera.position.y) / 3700)
    fire.value = 0.64 * density.value
    const origin = new T.Vector3()
    globes.forEach(({ orb, corona, strength }, i) => {
      orb.position.copy(starPosition(i, t))
      orb.lookAt(origin)
      orb.rotateZ(0.62 * i)
      corona.position.copy(orb.position)
      strength.value = (i === 0 ? 1.1 : 0.85) * (1 + 0.48 * fire.value)
    })
  }
  return { update, globes }
}
