import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { randomSource, smooth } from '../../core/time.ts'
import { flare, V, turn } from '../flatland/space.ts'
import {
  railPoint,
  ringRadius,
  ringTilt,
  shellRadius,
  sunAxis,
  worker,
  workerNormal,
} from './layout.ts'

function panels(parent: T.Object3D, material: T.Material, name: string) {
  const geometry = new T.BoxGeometry(1, 1, 1)
  const part = new T.Object3D(),
    transforms: T.Matrix4[] = [],
    colors: T.Color[] = []
  return {
    add(p: T.Vector3, x: number, y: number, z: number, c: number, yaw = 0, twist = 0) {
      part.position.copy(p)
      part.scale.set(x, y, z)
      part.rotation.set(0, yaw, twist, 'YXZ')
      part.updateMatrix()
      transforms.push(part.matrix.clone())
      colors.push(new T.Color(c))
    },
    finish() {
      const mesh = new T.InstancedMesh(geometry, material, transforms.length)
      transforms.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      mesh.name = name
      parent.add(mesh)
    },
  }
}
export function accelerator(scene: T.Scene) {
  const light = new T.DirectionalLight(0xffdeac, 3.95)
  light.position.copy(sunAxis)
  const rim = new T.DirectionalLight(0x79cffc, 2.5)
  rim.position.set(0.2, -0.4, -1)
  scene.add(light, rim, new T.HemisphereLight(0xabc7df, 0x305277, 1.19))
  const platform = new T.Group()
  platform.rotation.z = ringTilt
  scene.add(platform)
  const plate = new T.MeshStandardMaterial({ roughness: 0.44, metalness: 0.37 })
  const diode = new T.MeshBasicMaterial()
  const wall = panels(platform, plate, 'ring'),
    dots = panels(platform, diode, 'ring')
  function circle(r: number, h: number, thick: number, c: number, bright = false) {
    const torus = new T.Mesh(
      new T.TorusGeometry(r, thick, 10, 448),
      bright
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.31 })
    )
    torus.rotation.x = Math.PI / 2
    torus.position.y = h
    torus.name = 'ring'
    platform.add(torus)
  }
  for (const s of [-1, 1]) {
    circle(ringRadius + 0.29 * s, 0, 0.084, 0x81776c)
    circle(ringRadius + 0.47 * s, 0, 0.018, 0x6dcbfa, true)
    circle(ringRadius, 0.15 * s, 0.025, 0xb7cbda)
    circle(ringRadius, 0.18 * s, 0.009, 0x65d4f2, true)
  }
  circle(ringRadius, 0, 0.096, 0x8fc7d6)
  const random = randomSource(720)
  for (let i = 0; i < 480; i++) {
    const theta = (turn * i) / 480
    const at = (dx: number, y: number, z: number) =>
      V(dx, y, ringRadius + z).applyAxisAngle(V(0, 1, 0), theta)
    const station = i % 24 === 0
    const c = i % 6 === 0 ? 0xc69c6e : i % 2 === 0 ? 0x788892 : 0x404951
    wall.add(at(0, 0, 0), 0.046, 0.25, 0.85, c, theta)
    for (const s of [-1, 1]) {
      wall.add(at(0.116, 0, 0.3 * s), 0.169, 0.21, 0.225, c, theta)
      wall.add(at(0.11, 0.129, 0.31 * s), 0.137, 0.041, 0.148, 0xd6dbd9, theta)
      dots.add(at(0.105, 0.152, 0.31 * s), 0.077, 0.012, 0.03, i % 12 ? 0x95f0ff : 0xfeb969, theta)
      if (i % 6 === 0) {
        wall.add(at(0, 0, 0.53 * s), 0.47, 0.27, 0.27, 0xb89562, theta)
        wall.add(at(0.01, 0.16, 0.56 * s), 0.38, 0.039, 0.18, 0xdee6e8, theta)
        wall.add(at(0, 0, 1.13 * s), 0.055, 0.054, 0.98, 0xbbb1a3, theta)
        wall.add(at(0, 0, 1.37 * s), 0.52, 0.024, 0.7, 0x22507b, theta)
        for (let n = -2; n <= 2; n++)
          wall.add(at(0.12 * n, 0.016, 1.37 * s), 0.008, 0.005, 0.71, 0x99a9b4, theta)
        dots.add(at(0, 0.1, 1.72 * s), 0.054, 0.024, 0.04, 0xfac468, theta)
      }
      if (station) {
        wall.add(at(0.07, 0.25, 0.69 * s), 0.32, 0.82, 0.24, 0x7e7974, theta)
        wall.add(at(0.07, 0.74, 0.69 * s), 0.36, 0.19, 0.28, 0xbebcb7, theta)
        dots.add(at(0.07, 0.87, 0.69 * s), 0.29, 0.016, 0.17, 0x77eaff, theta)
        for (let k = 0; k < 7; k++)
          wall.add(
            at(-0.06 + 0.043 * k, 0.91, 0.69 * s),
            0.006,
            0.15 + 0.28 * random(),
            0.006,
            0xc6bfab,
            theta
          )
      }
    }
  }
  wall.finish()
  dots.finish()
  const beams = Array.from({ length: 12 }, (_, i) => {
    const f = flare(i % 2 ? 0xfdb972 : 0xa5f7ff, 0.9, 2.8, true)
    scene.add(f)
    return f
  })
  return (t: number) => {
    beams.forEach((f, i) => {
      const phase = (i % 2 === 0 ? 1 : -1) * ((t - 8) * 0.951 + (i * turn) / 12)
      f.position.copy(railPoint(phase))
      f.material.uniforms.level.value =
        (0.7 + 0.42 * Math.cos(0.8 * t + i)) * (1 - 0.8 * smooth(30, 50, t))
    })
  }
}

export function processShip(scene: T.Scene, alloy: T.Texture) {
  const hull = new T.Group()
  const silver = new T.MeshStandardMaterial({
    roughness: 0.48,
    metalness: 0.28,
    map: alloy,
    bumpMap: alloy,
    bumpScale: 0.005,
  })
  const walls = panels(hull, silver, 'worker')
  const lamps = panels(hull, new T.MeshBasicMaterial(), 'worker')
  const random = randomSource(84)
  for (let j = 0; j < 11; j++) {
    for (let k = 0; k < 7; k++) {
      const p = V((j - 5) * 0.045, 0.127, (k - 3) * 0.039)
      walls.add(p, 0.041, 0.013 + random() ** 2 * 0.05, 0.033, random() > 0.44 ? 0xc0cbd8 : 0x657985)
      if (random() > 0.9) lamps.add(p.clone().add(V(0, 0.036, 0)), 0.02, 0.004, 0.003, 0xffd49d)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const drum = new T.Mesh(new T.CylinderGeometry(0.047, 0.047, 0.29, 24), silver)
      drum.rotation.x = Math.PI * 0.5
      drum.position.set(s * 0.232, 0.11 - i * 0.098, 0.013)
      drum.name = 'worker'
      hull.add(drum)
      for (let j = 0; j < 8; j++) {
        const theta = (turn * j) / 8
        walls.add(
          V(s * 0.232 + 0.046 * Math.sin(theta), 0.11 - i * 0.098 + 0.046 * Math.cos(theta), 0.01),
          0.007,
          0.007,
          0.226,
          0x9d8052
        )
      }
      const insulator = new T.Mesh(
        new T.TorusGeometry(0.035, 0.004, 8, 28),
        new T.MeshBasicMaterial({ color: 0x36637a })
      )
      insulator.position.copy(drum.position)
      insulator.position.z += 0.148
      hull.add(insulator)
      lamps.add(V(s * 0.232, 0.11 - i * 0.098, 0.162), 0.036, 0.009, 0.004, 0x96dbff)
    }
    for (let k = 0; k < 8; k++) {
      walls.add(V(0.42 * s, (k - 3.5) * 0.013, 0.045), 0.154, 0.007, 0.01, 0xc69a6c)
    }
    for (const y of [-0.22, 0.22]) {
      for (let k = 0; k < 10; k++) {
        walls.add(V(0.338 * s, y + Math.sign(y) * k * 0.022, 0.014), 0.305, 0.002, 0.004, 0x74a5ce)
      }
      walls.add(V(0.343 * s, y * 1.98, 0.002), 0.34, 0.008, 0.029, 0xddddde)
      walls.add(V(0.49 * s, y * 1.43, 0.004), 0.011, 0.23, 0.015, 0xe3a24a)
      walls.add(V(0.19 * s, y * 1.43, 0.004), 0.012, 0.23, 0.016, 0xe3a24a)
    }
    const lens = flare(0x50cfff, 0.88, 0.19, true)
    lens.position.set(0.513 * s, 0.012, -0.368)
    hull.add(lens)
  }
  walls.add(V(), 0.53, 0.23, 0.32, 0x8798a3)
  walls.add(V(0, 0.033, 0.18), 0.34, 0.21, 0.13, 0xc9b799)
  walls.add(V(0, 0.04, 0.254), 0.26, 0.09, 0.017, 0x142333)
  for (let i = -5; i <= 5; i++) {
    lamps.add(V(i * 0.022, 0.059, 0.264), 0.012, 0.017, 0.008, 0xfdbc87)
    walls.add(V(i * 0.04, -0.076, 0.17), 0.025, 0.071, 0.055, 0x8a827a)
  }
  for (const s of [-1, 1]) {
    walls.add(V(0.41 * s, 0, 0), 0.36, 0.074, 0.08, 0xa1927e)
    walls.add(V(0.512 * s, 0.015, 0), 0.134, 0.189, 0.25, 0xd9caa8)
    walls.add(V(0.512 * s, 0.028, 0.123), 0.116, 0.174, 0.018, 0x70665b)
    for (let j = -3; j <= 3; j++) {
      walls.add(V(0.512 * s, 0.022 * j + 0.02, 0.138), 0.121, 0.011, 0.009, 0x999b99)
    }
    walls.add(V(0.51 * s, 0, -0.219), 0.042, 0.061, 0.27, 0x847668)
    lamps.add(V(0.51 * s, 0, -0.363), 0.037, 0.047, 0.021, 0x52edff)
    for (const q of [-1, 1]) {
      walls.add(V(0.342 * s, 0.21 * q, 0), 0.021, 0.36, 0.021, 0xa49a8b)
      for (let k = 0; k < 5; k++) {
        walls.add(V((0.214 + 0.061 * k) * s, 0.315 * q, 0), 0.057, 0.226, 0.019, 0x134972)
        walls.add(V((0.214 + 0.061 * k) * s, 0.314 * q, 0.012), 0.057, 0.004, 0.004, 0x87a1bd)
      }
      lamps.add(V(0.47 * s, 0.425 * q, 0), 0.014, 0.014, 0.014, 0xffbe81)
    }
  }
  walls.finish()
  lamps.finish()
  const spots: ReturnType<typeof flare>[] = []
  for (const x of [-0.51, 0.51]) {
    const stylus = new T.Mesh(
      new T.CylinderGeometry(0.004, 0.002, 0.72, 8),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.72,
        color: 0x86fbff,
        blending: T.AdditiveBlending,
      })
    )
    stylus.position.set(x, 0, -0.706)
    stylus.rotation.x = Math.PI * 0.5
    hull.add(stylus)
    const f = flare(0x8cffff, 2.35, 0.296, true)
    f.position.set(x, 0, -1.03)
    f.renderOrder = 5
    spots.push(f)
    hull.add(f)
  }
  hull.name = 'worker'
  scene.add(hull)
  const proxy = mergeGeometries([
    new T.BoxGeometry(0.094, 0.051, 0.071),
    new T.BoxGeometry(0.2, 0.011, 0.024),
    ...[-1, 1].map((s) => new T.BoxGeometry(0.05, 0.142, 0.008).translate(0.074 * s, 0, 0)),
  ])
  const workers = new T.InstancedMesh(
    proxy,
    new T.MeshStandardMaterial({ color: 0x939899, map: alloy }),
    1200
  )
  const point = new T.Object3D(),
    dot = new T.InstancedMesh(
      new T.BoxGeometry(0.059, 0.018, 0.017),
      new T.MeshBasicMaterial({ color: 0x79f6ff }),
      1200
    )
  workers.name = dot.name = 'worker'
  for (let i = 0; i < 1200; i++) {
    point.position.setFromSphericalCoords(
      shellRadius + 0.77,
      Math.acos(1 - (2 * (i + 0.5)) / 1200),
      i * 2.399963
    )
    if (point.position.z > 11.1 && point.position.y > -0.14 && point.position.y < 6.4)
      point.position.y *= -1
    point.lookAt(0, 0, 0)
    point.updateMatrix()
    workers.setMatrixAt(i, point.matrix)
    point.position.multiplyScalar(1.003)
    point.updateMatrix()
    dot.setMatrixAt(i, point.matrix)
  }
  scene.add(workers, dot)
  return (t: number) => {
    const scale = smooth(36, 41, t) * (1 - smooth(56, 60, t))
    hull.visible = workers.visible = dot.visible = scale > 0.0001
    hull.scale.setScalar(scale)
    hull.position.copy(worker(t))
    hull.lookAt(workerNormal(t).multiplyScalar(50))
    spots.forEach(
      (s, i) => (s.material.uniforms.level.value = (2 + 0.41 * Math.sin(26 * t + i)) * scale)
    )
    workers.rotation.y = dot.rotation.y = (t - 45) * 0.019
    workers.scale.setScalar(1 + 0.42 * (1 - scale))
    dot.scale.copy(workers.scale)
  }
}
export function filaments(scene: T.Scene) {
  const random = randomSource(42),
    points = []
  for (let i = 0; i < 2200; i++) {
    const a = random() * turn,
      b = random(),
      r = 11 + 7 * random()
    for (let j = 0; j < 35; j++) {
      for (const u of [j / 35, (j + 1) / 35]) points.push(a, u, b, r)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 4))
  const uniforms = { age: { value: 0 } }
  const lines = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      vertexShader: `uniform float age;in vec4 shape;out float power;
    void main(){
      float a=shape.x,u=shape.y,b=shape.z;
      float phase=age-b*1.8;
      float s=smoothstep(7.2,11.2,phase);
      float y=mix(18.*u-4.,-9.*u, smoothstep(9.,14.4,phase));
      float r=mix(18.7,shape.w,s)-smoothstep(10.,14.,phase)*4.2;
      a+=s*(.23*sin(3.*u+age*.76+b*3.)+.036*cos(9.*u+b*7.+age));
      vec3 pos=vec3(r*sin(a),s*y+cos(a)*1.08,r*cos(a));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      power=s*(1.-smoothstep(12.8,15.,age))*(.5-.5*cos(u*6.283185))*(.12+b*.49);
    }`,
      fragmentShader: `in float power;out vec4 result;void main(){result=vec4(.58,.83,1.,power);}`,
    })
  )
  geo.setAttribute('shape', geo.getAttribute('position'))
  lines.frustumCulled = false
  scene.add(lines)
  return (t: number) => {
    lines.visible = t >= 7 && t < 15
    uniforms.age.value = t
  }
}
