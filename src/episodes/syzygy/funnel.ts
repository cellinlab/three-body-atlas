import * as T from 'three'
import { randomSource, smooth } from '../../core/time.ts'
import { axis, across, along } from './physics.ts'

// Material lost from the wider landscape. Follow a family of expanding
// plumes that curl inward as the distance from the planet increases.
// The same helix is seen across its axis, from below and from within.
export function funnel(scene: T.Scene) {
  const rng = randomSource(30791)
  const random = () => rng() + rng() + rng() + rng() - 2
  const phase = { value: 0 },
    start = { value: 0 },
    aspect = { value: 0 }
  const count = 230000
  const g = new T.BufferGeometry()
  const coords = [],
    tint = [],
    extra = []
  // Each band has its own thickness, cross-section and winding. Substreams
  // remain coherent as they rotate. The brightest particles are rare.
  for (let b = 0; b < 92; b++) {
    const a = (2 * Math.PI * (b % 4)) / 4 + random() * 0.29
    const r = 0.95 + random() * 0.3
    const width = 0.007 + 0.14 * rng() ** 2
    const rate = 0.88 + rng() * 0.24
    const w = 5.7 + random() * 0.53
    for (let i = 0; i < count / 92; i++) {
      const f = rng(),
        dust = rng(),
        seed = rng(),
        hot = rng() ** 12
      const spread = width * (1 + dust ** 4 * 6)
      coords.push(f, a + random() * spread, r + random() * spread)
      extra.push(rate, w, seed, hot)
      const warm = rng() > 0.19
      const v = 0.82 + 1.1 * seed + 0.72 * hot
      if (warm) tint.push(v, v * (0.54 + hot * 0.21), v * (0.18 + hot * 0.38))
      else tint.push(0.44 * v, 0.7 * v, v)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('trail', new T.Float32BufferAttribute(extra, 4))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const uniform = {
    phase,
    start,
    aspect,
    axis: { value: axis },
    across: { value: across },
    along: { value: along },
  }
  const swirl = new T.Points(
    g,
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      uniforms: uniform,
      vertexShader: `
   uniform float phase,start,aspect;
   uniform vec3 axis,across,along;
   attribute vec4 trail;
   attribute vec3 color;
   varying vec3 tint;
   varying float glow;
   void main(){
     float u=fract(position.x+phase*.006*trail.x);
     float f=(u+.64*u*u)/1.64;
     float ripple=sin(27.*f+position.y*3.5+.08*phase)*.032;
     float a=position.y+trail.y*f+phase*.038+ripple;
     float radius=(3900.-3100.*f)*(position.z+.16*sin(8.*f+position.y)+.07*cos(a*3.));
     float h=350.+11300.*f;
     vec3 p=axis*h+(across*cos(a)+along*sin(a))*radius;
     vec4 mv=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     float energy=smoothstep(.005,.19,f)*(1.-smoothstep(.87,1.,f));
     float gate=1.-smoothstep(start*.06,start,f);
     float nearby=smoothstep(24.,560.,-mv.z);
     float scale=aspect/max(1.,-mv.z);
     float dia=scale*(4.2+14.5*trail.w+5.3*trail.z);
     glow=trail.w;
     gl_PointSize=clamp(dia,1.32,15.);
     float contrast=(1.+1.19*exp(-abs(mv.z)*.00015))*(.41+.59*smoothstep(46.,52.,phase))*(1.-.49*smoothstep(59.,71.,phase));
     tint=color*min(1.,dia*.78)*energy*nearby*gate*contrast;
   }`,
      fragmentShader: `
    varying vec3 tint;
    varying float glow;
    void main(){
      vec2 d=2.*gl_PointCoord-1.;
      float r=dot(d,d);
      gl_FragColor=vec4(tint*( .27*exp(-3.*r)+(1.+glow)*exp(-9.*r)),1.);
    }`,
    })
  )
  swirl.frustumCulled = false
  scene.add(swirl)

  // Sparse transparent, undulating sheets between the solid streaks. Real
  // triangles, laid along the same axis. Grazing angles reveal their layers.
  const strands = new T.BufferGeometry()
  const curve = [],
    uv = [],
    color = [],
    indices = []
  for (let j = 0; j < 40; j++) {
    const theta = ((j % 4) * Math.PI) / 2 + random() * 0.19
    const radius = 0.94 + random() * 0.22
    const pitch = 5.7 + random() * 0.48
    const width = 0.018 + 0.18 * rng()
    const shade = j % 5 ? [1, 0.53, 0.22] : [0.22, 0.51, 1]
    for (let k = 0; k <= 190; k++) {
      const f = k / 190
      for (let side = 0; side < 2; side++) {
        const base = curve.length / 3
        curve.push(f, theta + f * pitch, radius + (side - 0.5) * width)
        uv.push(f, side)
        color.push(...shade)
        if (k && side) indices.push(base - 3, base - 2, base, base - 3, base, base - 1)
      }
    }
  }
  strands.setAttribute('position', new T.Float32BufferAttribute(curve, 3))
  strands.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  strands.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  strands.setIndex(indices)
  const streams = new T.Mesh(
    strands,
    new T.ShaderMaterial({
      uniforms: uniform,
      side: T.DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform vec3 axis,across,along;
      uniform float phase,start;
      attribute vec3 color;
      varying vec2 at;
      varying vec3 tint;
      void main(){
        float f=position.x;
        float a=position.y+.038*phase+.055*sin(f*13.+.2*phase);
        float r=(3900.-3100.*f)*(position.z+.11*sin(f*12.+position.y*2.));
        vec3 p=axis*(350.+11300.*f)+(across*cos(a)+along*sin(a))*r;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        at=uv;
        float fade=smoothstep(.02,.23,f)*(1.-smoothstep(.84,1.,f))*(1.-smoothstep(start*.06,start,f));
        tint=color*fade*.089*smoothstep(130.,1500.,-mv.z);
      }`,
      fragmentShader: `
      varying vec2 at;
      varying vec3 tint;
      void main(){
        float k=4.*at.y*(1.-at.y);
        gl_FragColor=vec4(tint*k*k*(.77+.23*sin(67.*at.x)),1.);
      }`,
    })
  )
  streams.frustumCulled = false
  scene.add(streams)
  return function update(t: number, cam: T.PerspectiveCamera, height: number) {
    phase.value = t
    start.value = Math.max(0.0001, 2.1 * smooth(34, 59, t))
    swirl.visible = streams.visible = t > 34
    aspect.value = (height * 0.5) / Math.tan((cam.fov * Math.PI) / 360)
  }
}
