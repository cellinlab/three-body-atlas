import * as T from 'three'

// Reconstruct the world-space line of sight from the fragment's view vector.
// Forward scattering peaks towards the morning sun. A shallow second layer of
// dust hangs over the ground, with its optical depth integrated along the ray.
const haze = `
uniform float dayTime;
uniform sampler2D drift;
vec3 grade(vec3 c,vec3 sight,vec3 sun){
 float dist=max(.001,length(sight));
 vec3 d=sight/dist;
 float forward=max(0.,dot(d,sun));
 float limit=min(340.,dist);
 vec3 mid=cameraPosition+.53*d*limit;
 float low=exp(-.102*max(mid.y,0.));
 vec2 wind=vec2(dayTime,-.14*dayTime);
 float billow=texture2D(drift,(mid.xz-wind*.52)*.0038).r;
 float haze=.34+billow*2.;
 float inscatter=1.-exp(-limit*(.00064+.0051*low)*haze);
 vec3 air=mix(vec3(.66,.49,.395),vec3(1.,.77,.48),pow(forward,5.));
 c=mix(c,air,.72*inscatter);
 c+=vec3(.32,.18,.064)*pow(forward,23.)*(.24+inscatter);
 float grey=dot(c,vec3(.21,.68,.11));
 c=mix(vec3(grey),c,.90);
 c=(c-.37)*1.10+.354;
 c+=vec3(-.018,.008,.046)*(1.-smoothstep(.03,.42,grey));
 return c;
}`
export function sunlight(scene: T.Scene, dust: T.Texture, sun: T.Vector3) {
  const clock = { value: 0 }
  const done = new Set<T.Material>()
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    for (const mat of [obj.material].flat()) {
      if ((!mat.isMeshStandardMaterial && !mat.isMeshLambertMaterial) || done.has(mat)) continue
      done.add(mat)
      const material: T.Material = mat
      const original = material.onBeforeCompile.bind(mat)
      const key = material.customProgramCacheKey()
      material.customProgramCacheKey = () => key + '-loess-v1'
      material.onBeforeCompile = (shader, renderer) => {
        original(shader, renderer)
        shader.uniforms.dayTime = clock
        shader.uniforms.drift = { value: dust }
        shader.uniforms.riseDirection = { value: sun }
        // vViewPosition is not always present in Lambert shaders.
        shader.vertexShader =
          'varying vec3 vista;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `
         #include <project_vertex>
         vista=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
       `
          )
        shader.fragmentShader =
          haze +
          '\nvarying vec3 vista; uniform vec3 riseDirection;\n' +
          shader.fragmentShader.replace(
            '#include <fog_fragment>',
            `
          gl_FragColor.rgb=grade(gl_FragColor.rgb,vista,riseDirection);
          #include <fog_fragment>
       `
          )
      }
    }
  })
  return clock
}

// Signal standards mark groups of computing lanes. Only poles inside the
// service passages are used so cloth never intersects the packed ranks.
export function standards() {
  const pos: number[] = [],
    cloth: number[] = [],
    col: number[] = []
  function tri(a: number[], b: number[], c: number[], color: number, wind = false) {
    const tint = new T.Color(color)
    for (const [x, y, z] of [a, b, c]) {
      pos.push(x, y, z)
      col.push(tint.r, tint.g, tint.b)
      cloth.push(wind ? x : 0)
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = (2 * Math.PI * j) / 5,
      y = x + Math.PI * 0.4
    const a = [0.062 * Math.sin(x), 0, 0.062 * Math.cos(x)],
      b = [0.062 * Math.sin(y), 0, 0.062 * Math.cos(y)]
    const c = [a[0] * 0.6, 6.84, a[2] * 0.6],
      d = [b[0] * 0.6, 6.84, b[2] * 0.6]
    tri(a, b, c, 0x462e1e)
    tri(c, b, d, 0x442b1f)
  }
  for (let j = 0; j < 5; j++) {
    const f = (u: number, h: number) => [u, 6.64 - h - u * 0.07, -0.19 * u]
    const x = j * 0.54,
      y = x + 0.54
    for (const [i, k] of [
      [0, 0.1],
      [0.1, 1.39],
      [1.39, 1.49],
    ]) {
      const tint = i === 0.1 ? 0x9a1b0f : 0xc8974d
      tri(f(x, i), f(x, k), f(y, k), tint, true)
      tri(f(x, i), f(y, k), f(y, i), tint, true)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setAttribute('bend', new T.Float32BufferAttribute(cloth, 1))
  geo.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const mesh = new T.InstancedMesh(geo, material, 2500)
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  const t = { value: 0 }
  for (const mat of [depth, material])
    mat.onBeforeCompile = (s) => {
      s.uniforms.gust = t
      s.vertexShader =
        'attribute float bend; uniform float gust;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
    #include <begin_vertex>
    float phase=dot(instanceMatrix[3].xz,vec2(.13,.43))+3.8*bend-5.64*gust;
    transformed.z+=.13*bend*sin(phase);
    transformed.y+=.056*bend*sin(phase*.53);
  `
        )
    }
  mesh.customDepthMaterial = depth
  const mat = new T.Matrix4()
  let i = 0
  for (let side of [-1, 1])
    for (let z = 1; z < 100; z += 2)
      for (let x = 1; x < 50; x += 2) {
        const scale = (x + z) % 6 === 0 ? 1.16 : 0.97
        mat.makeScale(scale, scale, scale).setPosition(side * (48 + 59.04 * x), 0, 60 * z - 3000)
        mesh.setMatrixAt(i, mat)
        mesh.setColorAt(i++, new T.Color((x + z) % 4 ? 0xefe9d5 : 0x364661))
      }
  mesh.count = i
  mesh.castShadow = true
  return {
    mesh,
    t,
    dispose() {
      depth.dispose()
      mesh.dispose()
    },
  }
}
