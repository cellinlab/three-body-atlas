import * as T from 'three'
import { randomSource } from '../../core/time.ts'
import { air, sunAxis } from './physics.ts'

// Keep the fog on the distant crowd consistent with the horizon. The rays
// through the lowest dust layer pick up an extra warm forward-scattering term.
export function atmosphere(scene: T.Scene, dust: T.Texture) {
  const sun = { value: sunAxis(0) },
    clock = { value: 0 },
    weight = { value: 1 }
  const materials = new Set<T.Material>()
  scene.traverse((object) => {
    if (!(object instanceof T.Mesh)) return
    for (const material of [object.material].flat()) {
      if (
        !(material instanceof T.MeshStandardMaterial || material instanceof T.MeshLambertMaterial) ||
        materials.has(material)
      )
        continue
      materials.add(material)
      const compile = material.onBeforeCompile.bind(material)
      const key = material.customProgramCacheKey()
      material.customProgramCacheKey = () => key + '-alignment-aerial'
      material.onBeforeCompile = (s, r) => {
        compile(s, r)
        Object.assign(s.uniforms, { mainSun: sun, airWeight: weight })
        s.vertexShader =
          'varying vec3 observer;\n' +
          s.vertexShader.replace(
            '#include <project_vertex>',
            `
          #include <project_vertex>
          observer=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
        `
          )
        s.fragmentShader =
          'varying vec3 observer; uniform vec3 mainSun; uniform float airWeight;\n' +
          s.fragmentShader.replace(
            '#include <fog_fragment>',
            `
          float distanceToEye=max(.001,length(observer));
          float towards=max(0.,dot(observer/distanceToEye,mainSun));
          float clearance=observer.y+cameraPosition.y;
          vec3 rawColor=gl_FragColor.rgb;
          vec3 skyFill=vec3(.79,.86,1.08);
          float luminance=dot(rawColor,vec3(.23,.64,.13));
          gl_FragColor.rgb=(rawColor-.29)*1.08+.276;
          gl_FragColor.rgb*=mix(skyFill,vec3(1.),smoothstep(.02,.46,luminance));
          #include <fog_fragment>
          float rim=smoothstep(40.,580.,clearance)*(1.-smoothstep(200.,1450.,cameraPosition.y));
          vec3 distant=mix(vec3(.32,.29,.34),vec3(.92,.59,.37),.36+.64*pow(towards,3.));
          gl_FragColor.rgb=mix(gl_FragColor.rgb,distant+rawColor*.22,rim*.66*airWeight);
          float forward=exp(-length(observer/distanceToEye-mainSun)*6.);
          gl_FragColor.rgb+=airWeight*vec3(1.,.51,.153)*forward*(.075+.6*smoothstep(0.,820.,distanceToEye));
        `
          )
      }
    }
  })

  const rng = randomSource(10201)
  const tex = new T.InstancedBufferGeometry()
  const rect = new T.PlaneGeometry(1, 1)
  tex.setAttribute('position', rect.attributes.position)
  tex.setAttribute('uv', rect.attributes.uv)
  tex.setIndex(rect.index)
  const data = [],
    lift = []
  for (let i = 0; i < 290; i++) {
    const local = i < 175
    const theta = rng() * Math.PI * 2
    const r = local ? 12 + 21 * rng() : 46 + 300 * rng()
    const size = local ? 4 + rng() * 15 : 38 + rng() * 84
    data.push(Math.sin(theta) * r, local ? 3 + rng() * 17 : 2 + 5 * rng(), Math.cos(theta) * r, size)
    lift.push(18.2 + rng() * 6.1, (rng() - 0.5) * 2, local ? 1 : 0)
  }
  tex.setAttribute('start', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  tex.setAttribute('lift', new T.InstancedBufferAttribute(new Float32Array(lift), 3))
  tex.instanceCount = data.length / 4
  const plumes = new T.Mesh(
    tex,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      uniforms: { dirt: { value: dust }, clock, weight },
      vertexShader: `
      uniform float weight,clock;
      attribute vec4 start;
      attribute vec3 lift;
      varying vec3 puff;
      varying vec2 st;
      void main(){
        float u=max(0.,clock-lift.x);
        float d=u*u*(.034+.0108*u);
        float jet=smoothstep(0.,3.2,u)*(1.-smoothstep(8.,17.,u));
        vec3 p=start.xyz;
        p+=vec3(.062,1.,-.24)*d;
        p.xz+=normalize(p.xz)*u*(.96+.42*lift.y);
        p.x+=(1.-lift.z)*clock*.51;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mv.xy+=position.xy*vec2(1.,mix(.22,.79,lift.z))*start.w*(1.+u*.078);
        gl_Position=projectionMatrix*mv;
        st=uv;
        float opacity=mix(.086,.107*jet,lift.z);
        puff=vec3(start.xz*.1,opacity*weight*smoothstep(2.,14.,-mv.z));
      }`,
      fragmentShader: `
      uniform sampler2D dirt;
      uniform float clock;
      varying vec3 puff;
      varying vec2 st;
      void main(){
        vec2 p=st-.5;
        float a=texture2D(dirt,puff.xy+.16*p+.006*clock).r;
        float b=texture2D(dirt,puff.yx+p*.33-.008*clock).g;
        float w=1.-smoothstep(.002,.235,dot(p,p));
        float opacity=w*puff.z*smoothstep(.17,.72,a+b);
        gl_FragColor=vec4(vec3(.87,.637,.425)+a*.24,opacity);
      }`,
    })
  )
  plumes.frustumCulled = false
  scene.add(plumes)
  return (t: number, eye: T.Vector3) => {
    clock.value = t
    sun.value.copy(sunAxis(t))
    weight.value = air(t) * Math.exp(-eye.y / 2800)
    plumes.visible = weight.value > 0.01
  }
}
