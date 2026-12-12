import * as T from 'three'
import type { Wave } from './crowd-motion.ts'

// Reconstruct real addresses from gl_VertexID. The inner patch renders every
// person. A stratified subset covers the whole 100 × 100 block formation.
// The larger footprint of a distant sample represents several operators.
const vertex = `
#include <fog_pars_vertex>
uniform vec3 offset;
uniform vec4 grid;
uniform vec3 field;
uniform float px;
varying vec3 tint;
varying vec2 tilt;
varying float bright, extent, coverage;
uint salt(uint i){
 uint h=(i^(i>>16u))*0x7feb352du;
 h=(h^(h>>15u))*0x846ca68bu;
 return h^(h>>16u);
}
void main(){
 int slot=gl_VertexID;
 #ifdef CLOSE
  int block=slot/3000;
  int lane=slot%3000;
  int ix=int(grid.x)+block%12-6;
  int iz=int(grid.y)+block/12-6;
  if(ix<0||ix>=100||iz<0||iz>=100){
    gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
  }
 #else
  int block=slot/75;
  int lane=(slot%75)*40+int(salt(uint(slot))%40u);
  int ix=block%100, iz=block/100;
 #endif
 int row=40*iz+lane/75;
 int col=25*ix+(lane%75)/3;
 int role=lane%3;
 int id=3*(2500*row+col)+role;
 uint key=salt(uint(id));
 float shift=float((key>>20u)&1023u)/511.5-1.;
 vec3 n=vec3(float(key&1023u)/511.5-1.,float((key>>10u)&1023u)/511.5-1.,shift);
 float x=48.+59.04*abs(float(ix)-49.5)-29.52+2.52+mod(abs(float(col)-1249.5),25.)*2.16;
 x*=ix<50?-1.:1.;
 x+=role==2?0.:(role==1?.54:-.54);
 float z=60.*float(iz)-2998.+(float(row%40)+.5)*1.4+(role==2?.35:-.35);
 vec3 point=offset+vec3(grid.z*x-grid.w*z,.94,grid.w*x+grid.z*z);
 float crest=.38*sin(.058*x+.029*z)*cos(.046*z-.013*x);
 point+=vec3(n.x*field.x,(.62*n.y+crest)*field.y,n.z*field.x);
 vec4 mvPosition=modelViewMatrix*vec4(point,1.);
 float dist=length(mvPosition.xyz);
 float edge=248.+63.*shift;
 #ifdef CLOSE
  bool hidden=dist<95.+8.*n.x||dist>edge;
  float diameter=2.8;
 #else
  bool hidden=dist<=edge;
  float diameter=mix(4.,7.,smoothstep(320.,850.,dist));
 #endif
 if(hidden||mvPosition.z>0.){
  gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
 }
 float spin=field.z*(n.x*.7+n.z*.3);
 tilt=vec2(cos(spin),sin(spin));
 bright=float(key>>31u);
 float fade=smoothstep(4800.,10500.,dist);
 float sun=smoothstep(42.,410.,offset.y);
 tint=mix(vec3(.041,.025,.021),vec3(.20,.117,.055),sun*.64)*(1.+n.z*.41);
 coverage=(1.-fade)*(1.-.91*smoothstep(920.,5250.,dist));
 gl_Position=projectionMatrix*mvPosition;
 extent=clamp(px*diameter/max(1.,-mvPosition.z),1.05,36.);
 gl_PointSize=extent;
 #include <fog_vertex>
}
`
const fragment = `
#include <fog_pars_fragment>
varying vec3 tint;
varying vec2 tilt;
varying float bright, extent, coverage;
void main(){
 vec2 v=mat2(tilt.x,tilt.y,-tilt.y,tilt.x)*(gl_PointCoord-.5);
 float w=min(.25,.29/extent);
 v.x*=2.*bright-1.;
 float torso=max(abs(v.x)-.083,abs(v.y+.063)-.171);
 float head=length(v+vec2(0.,.27))-.047;
 float legs=max(abs(abs(v.x)-(.033+.19*v.y))-.032,abs(v.y-.189)-.137);
 float nearArm=max(abs(v.y+.152+.75*(v.x-.065))-.033,abs(v.x-.124)-.071);
 float farArm=max(abs(v.y+.157+1.38*(v.x+.062))-.033,abs(v.x+.108)-.068);
 float pennant=max(abs(v.y+.329)-.059,abs(v.x-.236)-.071);
 float profile=min(min(min(torso,head),legs),min(min(nearArm,farArm),pennant));
 if(profile>w)discard;
 float flag=(1.-bright)*(1.-smoothstep(-.025,.055,pennant));
 gl_FragColor=vec4(mix(tint,vec3(.83,.67,.43),flag*.94),coverage);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}
`

export function swarms() {
  const group = new T.Group()
  const viewport = new T.Vector4()
  const models = [true, false].map((close) => {
    const geometry = new T.BufferGeometry()
    const count = close ? 144 * 3000 : 75 * 10000
    geometry.setAttribute('position', new T.BufferAttribute(new Uint8Array(count), 1))
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), 6000)
    const uniforms = T.UniformsUtils.merge([
      T.UniformsLib.fog,
      {
        field: { value: new T.Vector3() },
        offset: { value: new T.Vector3() },
        grid: { value: new T.Vector4() },
        px: { value: 1000 },
      },
    ])
    const material = new T.ShaderMaterial({
      defines: close ? { CLOSE: 1 } : {},
      fog: true,
      transparent: !close,
      depthWrite: close,
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
    })
    const mesh = new T.Points(geometry, material)
    mesh.renderOrder = -2
    mesh.frustumCulled = false
    mesh.onBeforeRender = (renderer, _, camera) => {
      uniforms.px.value =
        renderer.getCurrentViewport(viewport).w * 0.5 * camera.projectionMatrix.elements[5]
    }
    group.add(mesh)
    return mesh
  })
  function update(w: Wave, ix: number, iz: number, vertical: number) {
    const near = models[0]
    near.visible = vertical < 320 + w.depth && ix >= -6 && ix < 106 && iz >= -6 && iz < 106
    for (const { material } of models) {
      const u = material.uniforms
      u.offset.value.copy(w.center)
      u.grid.value.set(ix, iz, w.cos, w.sin)
      u.field.value.set(w.widening, w.depth, w.spin * 0.28)
    }
  }
  function dispose() {
    for (const m of models) {
      m.geometry.dispose()
      m.material.dispose()
    }
    group.clear()
  }
  return { group, update, dispose }
}
