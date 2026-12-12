import * as T from 'three'
import { randomSource } from '../../core/time.ts'
import { mesh, place, solid, noise, v } from '../universe-647/craft.ts'

export const rockAt = () => v(0, -25.5, 0)
export function inscription(x: number, y: number, z: number) {
  return v(x, y, z)
    .applyAxisAngle(v(1, 0, 0), (-Math.PI * 40) / 180)
    .add(rockAt())
}

function letters() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, 2048, 1024)
  const random = randomSource(80931)
  ctx.font = '148px "STKaiti", "Kaiti SC", "Songti SC", "Noto Serif CJK SC", serif'
  ctx.fillStyle = 'white'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  for (const [i, c] of [...'我们度过了幸福的一生'].entries()) {
    ctx.save()
    ctx.translate(233 + i * 175, 238 + random() * 8)
    ctx.rotate(0.031 * (random() - 0.5))
    ctx.fillText(c, 0, 0)
    ctx.restore()
  }
  // Weathered strokes on the lower courses. Only the unbroken sentence is transcribed.
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 10; i++) {
      const x = 156 + i * 174,
        y = 356 + 184 * j
      for (let k = 0; k < 12; k++) {
        const horizontal = random() > 0.54
        const u = random() * 125,
          w = random() * 118
        const s = 12 + random() * 62
        ctx.beginPath()
        ctx.strokeStyle = 'rgb(104,104,104)'
        ctx.lineWidth = 2 + random() * 6
        ctx.moveTo(x + u, y + w)
        ctx.lineTo(x + u + (horizontal ? s : 0), y + w + (horizontal ? 0 : s))
        ctx.stroke()
      }
    }
  }
  return new T.CanvasTexture(canvas)
}

const scan = `
 varying vec3 p;
 uniform sampler2D mask;
 uniform float t;
 ${noise}
 void main(){
   vec2 st=p.xy/vec2(12.8,6.4)+.5;
   float fissure=fbm(p.xy*1.66);
   float detail=n2(p.xy*37.)-.5;
   float dust=n2(p.xy*137.);
   float h=fbm(p.xy*vec2(1.3,6.3))+fbm(p.xy*vec2(14.3,5.3))*.28;
   vec2 u=st+.00094*vec2(detail,dust-.5);
   float a=texture2D(mask,u).r;
   vec2 bevel=vec2(.00107,.00345);
   float b=texture2D(mask,u+bevel).r;
   float back=texture2D(mask,u-bevel).r;
   float line=3.53-(t-46.32)*1.03;
   float passed=smoothstep(line-.42,line+.012,p.y);
   float band=exp(-abs(p.y-line)*19.);
   float edge=pow(max(0.,1.-2.*min(st.y,1.-st.y)),6.);
   float gloss=smoothstep(.44,.85,h);
   vec3 rock=mix(vec3(.039,.063,.105),vec3(.38,.54,.68),.46*fissure+.43*h+.35*detail);
   rock+=.073*dust+.042*gloss;
   rock*=.67+.091*sin(p.y*22.+fissure*9.+h*3.)+.12*sin(p.x*.41+p.y*2.+fissure*19.);
   rock*=.42+.58*passed;
   float flake=smoothstep(.16,.28,dust*.38+fissure*.62);
   vec3 letters=mix(vec3(.21,.27,.31),vec3(.84,.74,.54),smoothstep(.61,.84,a));
   float shade=1.-smoothstep(.09,.74,a-b);
   rock*=1.-.78*passed*max(0.,a-b);
   rock+=flake*letters*(.16*a+.26*a*a)*shade*passed;
   rock+=passed*flake*vec3(.89,.81,.62)*max(0.,a-back)*.91;
   rock*=1.-passed*.34*max(0.,back-a);
   rock+=vec3(.46,.85,1.)*(.51*band+.23*exp(-abs(p.y-line)*1.58));
   rock*=1.-edge*.49;
   gl_FragColor=vec4(rock,1.);
 }`

export function archive(scene: T.Scene) {
  const g = place(scene, new T.Group(), rockAt())
  g.rotation.x = (-Math.PI * 40) / 180
  const random = randomSource(1003)
  const outline = [
    [-6.12, 2.32],
    [-5.71, 2.91],
    [-1.3, 3.1],
    [2.4, 2.94],
    [5.75, 2.86],
    [6.12, 2.05],
    [5.77, 0.97],
    [4.28, 0.62],
    [3.74, -0.36],
    [3.02, -0.19],
    [2.67, -1.63],
    [1.38, -1.78],
    [0.17, -2.74],
    [-1.39, -2.31],
    [-2.76, -2.84],
    [-4.7, -2.51],
    [-6.06, -1.62],
    [-5.82, -0.21],
    [-6.12, 2.32],
  ]
  const shape = new T.Shape()
  shape.moveTo(...(outline[0] as [number, number]))
  for (let i = 1; i < outline.length; i++) {
    const [x, y] = outline[i - 1],
      [u, w] = outline[i]
    const count = Math.ceil(Math.hypot(x - u, y - w) * 5)
    for (let j = 1; j <= count; j++) {
      shape.lineTo(
        x + ((u - x) * j) / count + 0.116 * (random() - 0.5),
        y + ((w - y) * j) / count + 0.14 * (random() - 0.5)
      )
    }
  }
  const layer = mesh(
    g,
    new T.ExtrudeGeometry(shape, {
      bevelThickness: 0.059,
      bevelSize: 0.04,
      bevelSegments: 2,
      depth: 0.76,
    }),
    solid(0x17273a)
  )
  layer.position.z = -0.83
  const uniforms = { mask: { value: letters() }, t: { value: 46 } }
  const surface = mesh(
    g,
    new T.ShapeGeometry(shape),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: scan,
    })
  )
  const fragments = new Float32Array(68000 * 3)
  for (let i = 0; i < fragments.length; i += 3) {
    const depth = random(),
      x = random() * 29 - 14.5
    const y = 15 * random() - 7.5
    fragments[i] = x
    fragments[i + 1] = y
    fragments[i + 2] =
      Math.abs(y) < 3.3 && Math.abs(x) < 6.4
        ? -1 - depth * 4
        : 2 - depth * 5 + 0.7 * Math.sin(x * 1.76 + y * 0.56)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(fragments, 3))
  place(
    g,
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0x6ba8d8,
        transparent: true,
        opacity: 0.45,
        size: 0.019,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    )
  )
  const dome = mesh(
    g,
    new T.SphereGeometry(46, 32, 28),
    new T.MeshBasicMaterial({ color: 0x010714, side: T.BackSide })
  )
  return {
    layer,
    surface,
    dispose: () => uniforms.mask.value.dispose(),
    update(t: number) {
      g.visible = t >= 46 && t < 57
      dome.visible = g.visible
      uniforms.t.value = t
    },
  }
}
