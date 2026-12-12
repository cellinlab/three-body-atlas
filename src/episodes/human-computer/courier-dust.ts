import * as T from 'three'
import { randomSource } from '../../core/time.ts'
import { contacts, hoofPose, period, speed } from './courier-gait.ts'

export function contactMarks(amount: number) {
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 uvP;
      void main(){
        uvP=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 uvP;
      void main(){
        vec2 d=(uvP-.5)*2.;
        gl_FragColor=vec4(.054,.018,.009,.45*pow(max(0.,1.-dot(d,d)),2.));
      }`,
  })
  const mesh = new T.InstancedMesh(plane, material, amount * 5)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 8), 22)
  return mesh
}

export function trail(riders: number[][], direction: number) {
  const random = randomSource(721)
  const geometry = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geometry.setAttribute('position', quad.attributes.position)
  geometry.setAttribute('uv', quad.attributes.uv)
  geometry.setIndex(quad.index)
  const centers: number[] = [],
    samples: number[] = []
  for (const [x, z, offset] of riders) {
    contacts.forEach((strike, leg) => {
      const release = 0.17
      const hoof = hoofPose(strike + release, leg)
      for (let p = 0; p < 5; p++)
        for (let k = 0; k < 3; k++) {
          centers.push(x + hoof.x, z + hoof.z, offset - strike - release, k)
          samples.push(random() - 0.5, random(), random() - 0.5, p ? random() * 0.6 + 0.4 : 1.45)
        }
    })
  }
  geometry.instanceCount = centers.length / 4
  geometry.setAttribute('kick', new T.InstancedBufferAttribute(new Float32Array(centers), 4))
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(samples), 4))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 12), 29)
  const m = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      direction: { value: direction },
      stride: { value: period },
      speed: { value: speed },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 seed,kick;
      varying vec2 grid;
      varying float amount,id;
      uniform float clock,direction,stride,speed;
      void main(){
        float t=mod(clock/stride+kick.z+kick.w,3.)*stride;
        float x=kick.x+direction*.7*t+seed.x*t*.78;
        float y=.067+.32*t+seed.y*.5*t;
        float z=kick.y+speed*t+seed.z*t+.38*(1.-exp(-t*6.));
        float r=(.075+sqrt(t)*.48)*seed.w;
        vec4 center=modelViewMatrix*vec4(x,y,z,1.);
        gl_Position=projectionMatrix*(center+vec4(position.xy*r,0.,0.));
        grid=position.xy;
        id=seed.w*19.;
        amount=.28*(1.-smoothstep(0.,stride*3.,t))*(1.-smoothstep(29.,160.,-center.z));
        amount*=smoothstep(0.,.075,t)*(1.-smoothstep(.8,1.6,t));
      }`,
    fragmentShader: `
      varying vec2 grid;
      varying float amount,id;
      float hash(vec2 p){vec3 d=fract(p.xyx*vec3(.107,.113,.101));d+=dot(d,d.yzx+33.);return fract((d.x+d.y)*d.z);}
      float noise(vec2 p){
        vec2 i=floor(p),d=fract(p);d=d*d*(3.-2.*d);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),d.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),d.x),d.y);
      }
      void main(){
        float d=1.-dot(grid,grid);
        if(d<0.)discard;
        float grit=noise(grid*4.+id)*.65+noise(grid*9.-id)*.35;
        gl_FragColor=vec4(vec3(.58,.348,.159),amount*d*d*(.6+grit*.9));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geometry, m)
  return {
    mesh,
    update(t: number) {
      m.uniforms.clock.value = t
    },
  }
}
