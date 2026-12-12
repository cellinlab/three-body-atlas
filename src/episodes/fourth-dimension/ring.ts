import * as T from 'three'
import { v, tilt, turn, scaleAt } from './camera.ts'
import { smooth, randomSource } from '../../core/time.ts'
const tau = 2 * Math.PI
// The repeating copper pattern follows the torus rather than the camera.
function circuit() {
  const c = document.createElement('canvas')
  c.width = c.height = 1536
  const g = c.getContext('2d')!,
    r = randomSource(741)
  g.fillStyle = '#191d26'
  g.fillRect(0, 0, c.width, c.height)
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 12; j++) {
      const x = i * 64,
        y = j * 128
      g.save()
      g.translate(x, y)
      if (r() < 0.5) {
        g.translate(64, 128)
        g.rotate(Math.PI)
      }
      g.fillStyle = r() < 0.65 ? '#373943' : '#494b55'
      g.fillRect(1, 1, 61, 123)
      g.fillStyle = '#0c0d18'
      g.fillRect(5, 22, 25, 80)
      g.fillStyle = r() > 0.85 ? '#af7e46' : '#72737b'
      for (let k = 0; k < 11; k++) g.fillRect(8, 25 + 6.9 * k, r() * 16 + 6, 3)
      g.lineWidth = 1.5
      for (let k = 0; k < 6; k++) {
        g.beginPath()
        g.moveTo(4, 4 + k * 3)
        g.lineTo(55 - k * 3, 4 + k * 3)
        g.lineTo(57 - k * 3, 10 + k * 3)
        g.lineTo(57 - k * 3, 120 - k * 3)
        g.lineTo(3, 120 - k * 3)
        g.strokeStyle = k === 0 ? '#b48d62' : r() > 0.53 ? '#989a9c' : '#564f43'
        g.stroke()
      }
      g.restore()
    }
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = r() < 0.9 ? '#fbc76f' : '#bde8ff'
    g.fillRect(r() * 1536, r() * 1536, 1 + r() * 5, 1)
  }
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 2)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 6
  return tex
}
export function relic(scene: T.Scene) {
  const pivot = new T.Group(),
    root = new T.Group()
  pivot.rotation.y = tilt
  pivot.name = 'ring'
  scene.add(pivot)
  pivot.add(root)
  const mat = new T.MeshStandardMaterial({
    color: 0xc9daf7,
    metalness: 0.65,
    roughness: 0.46,
    map: circuit(),
    emissive: 0x10080a,
  })
  mat.bumpMap = mat.map
  mat.bumpScale = 0.077
  const hull = new T.Mesh(new T.TorusGeometry(35, 9.61, 96, 288), mat)
  root.add(hull)
  const metal = new T.MeshStandardMaterial({ color: 0xa17142, metalness: 0.56, roughness: 0.39 })
  const light = new T.MeshBasicMaterial({ color: 0xffb866 })
  const spine = new T.MeshStandardMaterial({ color: 0x343341, metalness: 0.65, roughness: 0.3 })
  const r = randomSource(254)
  const blocks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.43, metalness: 0.48 }),
    22528
  )
  const lights = new T.InstancedMesh(new T.BoxGeometry(), light, 22528)
  root.add(blocks, lights)
  const temp = new T.Object3D()
  const point = (a: number, b: number, d: number) =>
    v((35 + d * Math.cos(b)) * Math.cos(a), (35 + d * Math.cos(b)) * Math.sin(a), d * Math.sin(b))
  const tint = [0x4f566a, 0x67625b, 0x535464, 0xa79475, 0x58566f, 0x1b1e27, 0x583624]
  for (let i = 0; i < blocks.count; i++) {
    const j = Math.floor(i / 64),
      k = i % 64,
      a = (tau * j) / 352,
      b = (tau * (k + 0.5)) / 64
    const h = 0.08 + r() ** 6 * 1.07
    temp.position.copy(point(a, b, 9.605 + h / 2))
    temp.rotation.set(0, -b, a, 'ZYX')
    temp.scale.set(h, 0.081 + 0.331 * r(), 0.17 + r() * 0.45)
    temp.updateMatrix()
    blocks.setMatrixAt(i, temp.matrix)
    blocks.setColorAt(i, new T.Color(tint[Math.floor(r() * tint.length)]))
    temp.position.copy(point(a, b, 9.62 + h))
    temp.scale.set(0.012, 0.016, 0.018 + r() ** 4 * 0.43)
    temp.updateMatrix()
    lights.setMatrixAt(i, temp.matrix)
  }
  const rib = new T.InstancedMesh(new T.TorusGeometry(9.92, 0.119, 8, 72), metal, 88)
  const arch = new T.InstancedMesh(new T.TorusGeometry(10.2, 0.41, 6, 72), spine, 22)
  root.add(rib, arch)
  for (let i = 0; i < 88; i++) {
    const a = (tau * i) / 88
    temp.position.copy(point(a, 0, 0))
    temp.rotation.set(Math.PI / 2, 0, a, 'ZYX')
    temp.scale.setScalar(1)
    temp.updateMatrix()
    rib.setMatrixAt(i, temp.matrix)
    if (i % 4 === 0) arch.setMatrixAt(i / 4, temp.matrix)
  }
  for (let j = 0; j < 12; j++) {
    const b = (tau * j) / 12
    for (const step of [-1, 0, 1]) {
      const d = 10.18 + step * 0.088
      const line = new T.Mesh(
        new T.TorusGeometry(35 + d * Math.cos(b), step === 0 ? 0.044 : 0.095, 6, 232),
        step === 0 ? light : metal
      )
      line.position.z = d * Math.sin(b) + step * 0.14
      root.add(line)
    }
  }
  const beam = new T.Mesh(
    new T.TorusGeometry(35, 10.46, 60, 160),
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 n,l; varying vec2 q;
    void main(){q=uv; n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);l=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n,l;varying vec2 q;
    void main(){float rim=pow(1.-abs(dot(normalize(l),normalize(n))),3.);
    float d=abs(fract(q.y*12.+.5)-.5);
    gl_FragColor=vec4(vec3(.36,.53,1.),rim*.21)+vec4(1.,.45,.19,1.)*.22*exp(-d*12.);
    }`,
    })
  )
  root.add(beam)
  return {
    hull,
    update(t: number) {
      root.rotation.z = turn(t)
      root.scale.setScalar(scaleAt(t))
      root.scale.y *= 1 - 0.991 * smooth(61, 64.15, t)
      root.scale.z *= 1 - 0.973 * smooth(61, 64.15, t)
      root.scale.x *= 1 + 0.62 * smooth(61, 64.15, t)
      pivot.visible = t < 64.15
    },
  }
}
