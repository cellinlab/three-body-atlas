import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { randomSource, smooth } from '../../core/time.ts'
import { offset, track, V } from './course.ts'

const steel = 0x455258,
  cream = 0xe4deca,
  ivory = 0xfcf6df,
  black = 0x1b2325,
  iron = 0x29383c,
  rust = 0xa33b18,
  yellow = 0xeb9a32,
  glass = 0x184354

function paint() {
  const c = document.createElement('canvas')
  c.width = 4096
  c.height = 384
  const g = c.getContext('2d')!,
    rng = randomSource(914)
  const base = g.createLinearGradient(0, 0, 0, 384)
  for (const [p, color] of [
    [0, '#253538'],
    [0.15, '#263036'],
    [0.568, '#101e25'],
    [0.57, '#a33920'],
    [1, '#452b25'],
  ] as const)
    base.addColorStop(p, color)
  g.fillStyle = base
  g.fillRect(0, 0, c.width, c.height)
  for (let j = 0; j < 10; j++)
    for (let i = -1; i < 44; i++) {
      const x = 99 * i + 43 * (j % 2),
        y = 40 * j
      g.fillStyle = 'rgba(125,152,174,' + 0.11 * rng() + ')'
      g.fillRect(x, y, 99, 40)
      g.strokeStyle = '#0004'
      g.strokeRect(x, y, 99, 40)
      g.fillStyle = '#ffffff24'
      g.fillRect(x, y + 1, 1, 39)
    }
  g.fillStyle = '#e7ad5b'
  g.fillRect(0, 9, 4096, 3)
  for (let i = 0; i < 4400; i++) {
    const x = rng() * 4096,
      y = rng() ** 3 * 340,
      l = rng() ** 4 * 130 + 3
    g.fillStyle = i % 3 === 0 ? '#ae572634' : '#090e1319'
    g.fillRect(x, y, rng() ** 3 * 8 + 0.45, l)
  }
  for (let i = 0; i < 34; i++) {
    const x = 104 + i * 115
    g.fillStyle = '#6f382759'
    g.fillRect(x, 23, 10, rng() * 82 + 27)
    g.fillStyle = '#808682'
    g.beginPath()
    g.ellipse(x, 26, 12, 6, 0, 0, 7)
    g.fill()
    g.fillStyle = '#10181c'
    g.fillRect(x - 10, 21, 20, 10)
  }
  g.fillStyle = '#ece5cc'
  g.font = 'bold 45px Arial'
  g.textAlign = 'center'
  g.fillText('J U D G M E N T   D A Y', 565, 93)
  g.font = 'bold 31px Arial'
  g.fillText('J U D G M E N T   D A Y', 3520, 90)
  for (const x of [330, 2093, 3700])
    for (let i = 0; i < 24; i++) {
      g.fillStyle = '#eeeac9'
      g.fillRect(x, 124 + i * 8, i % 4 === 0 ? 12 : 5, 1.8)
    }
  const m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 8
  return m
}
function hull(y: number) {
  const positions: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    tops: number[] = [],
    ends: number[] = []
  for (let i = 0; i <= 120; i++) {
    const dz = -Math.cos((Math.PI * i) / 120)
    for (const h of [y, y + 1]) {
      const z = dz * (102 + h * 0.46)
      const w =
        15.65 *
        Math.sqrt(Math.max(0, 1 - Math.abs(dz) ** (dz > 0 ? 4.3 : 9))) *
        (1 - 0.195 * smooth(0.53, 1, dz)) *
        (1 - 0.19 * (1 - smooth(-4, 4, h)))
      for (const sign of [-1, 1]) {
        positions.push(w * sign, h, z)
        uv.push(0.5 - (sign * z) / 216, (h + 5) / 15)
      }
    }
    if (i > 0) {
      const k = 4 * i
      faces.push(k - 4, k - 2, k, k, k - 2, k + 2, k - 3, k + 1, k - 1, k - 1, k + 1, k + 3)
      tops.push(k - 2, k - 1, k + 2, k + 2, k - 1, k + 3)
      ends.push(k - 4, k, k - 3, k - 3, k, k + 1)
    }
  }
  const g = new T.BufferGeometry()
  // The deck and side plating meet at a hard edge. Keep their normals independent.
  const count = positions.length / 3
  g.setAttribute('position', new T.Float32BufferAttribute(positions.concat(positions), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv.concat(uv), 2))
  g.setIndex(
    faces.concat(
      tops.map((i) => i + count),
      ends.map((i) => i + count)
    )
  )
  g.addGroup(0, faces.length, 0)
  g.addGroup(faces.length, tops.length + ends.length, 1)
  g.computeVertexNormals()
  return g
}

export function vessel() {
  const group = new T.Group(),
    random = randomSource(148)
  const levels = Array.from({ length: 36 }, () => new T.Group())
  group.add(...levels)
  const geo = levels.map(() => [] as T.BufferGeometry[])
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.69,
    metalness: 0.15,
    side: T.DoubleSide,
  })
  const skin = new T.MeshStandardMaterial({ map: paint(), roughness: 0.8, side: T.DoubleSide })
  const deck = new T.MeshStandardMaterial({ color: 0x716057, side: T.DoubleSide })
  const dark = new T.MeshStandardMaterial({ color: iron, side: T.DoubleSide })
  for (let k = -4; k < 10; k++) {
    const mesh = new T.Mesh(hull(k), [skin, k === 9 ? deck : dark])
    mesh.receiveShadow = mesh.castShadow = true
    levels[4 + k].add(mesh)
  }
  const part = (k: number, g: T.BufferGeometry, c: number, x: number, y: number, z: number) => {
    g.translate(x, y, z)
    const color = new T.Color(c)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let j = 0; j < colors.length; j += 3) color.toArray(colors, j)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo[k + 4].push(g)
  }
  const box = (
    k: number,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number
  ) => part(k, new T.BoxGeometry(w, h, d), c, x, y, z)
  const cyl = (k: number, c: number, x: number, y: number, z: number, r: number, h: number, n = 12) =>
    part(k, new T.CylinderGeometry(r, r, h, n), c, x, y, z)
  const rod = (k: number, c: number, a: T.Vector3, b: T.Vector3, r = 0.06) => {
    const d = b.clone().sub(a),
      m = a.clone().lerp(b, 0.5)
    const g = new T.CylinderGeometry(r, r, d.length(), 6).applyQuaternion(
      new T.Quaternion().setFromUnitVectors(V(0, 1), d.normalize())
    )
    part(k, g, c, m.x, m.y, m.z)
  }
  function rails(k: number, x: number, z: number, d: number, y: number) {
    for (let j = 0; j <= d; j += 2.15) cyl(k, cream, x, y + 0.52, z + j, 0.049, 1.1, 5)
    for (const h of [0.34, 0.73, 1.05]) box(k, cream, x, y + h, z + d / 2, 0.061, 0.061, d)
  }
  for (const s of [-1, 1]) {
    rails(10, 15.08 * s, -84, 147, 10)
    for (let i = 0; i < 23; i++) {
      const a = i / 23,
        b = (i + 1) / 23
      const post = (f: number, h: number) => V(s * 15.08 * Math.sqrt(1 - f ** 1.5), h, 63 + f * 42)
      rod(10, cream, post(a, 10), post(a, 11))
      for (const h of [10.5, 11]) rod(10, cream, post(a, h), post(b, h))
    }
    for (let i = 0; i < 12; i++) {
      const z = -76 + i * 13.5
      cyl(10, iron, 13 * s, 10.45, z, 0.44, 0.85)
      cyl(10, steel, 13 * s, 10.85, z, 0.54, 0.16)
    }
    for (let i = 0; i < 4; i++)
      rod(
        10,
        i % 2 ? steel : rust,
        V(s * (9 + 0.56 * i), 10.5, -40),
        V(s * (9 + 0.56 * i), 10.5, 73),
        0.22
      )
    for (let i = 0; i < 23; i++) box(10, cream, 10 * s, 10.65, -35 + 4.8 * i, 2.5, 0.14, 0.23)
    for (const z of [87, 93]) {
      box(10, steel, s * 4, 10.42, z, 4, 0.75, 3.4)
      for (const dz of [-0.8, 0.8]) rod(10, black, V(s * 2.6, 11, z + dz), V(s * 5.4, 11, z + dz), 0.74)
    }
    for (let j = 0; j < 26; j++)
      cyl(10, black, s * (2 + j * 0.123), 10.17, 102 - j * 0.61, 0.24, 0.27, 7)
  }
  for (let i = 0; i < 5; i++) {
    const z = -29 + 22 * i
    box(10, iron, 0, 10.42, z, 15, 0.84, 18)
    box(10, 0x93634c, 0, 10.93, z, 14.5, 0.32, 17.3)
    for (let j = -4; j <= 4; j++) box(10, steel, j * 1.54, 11.17, z, 0.27, 0.26, 17.2)
    for (const s of [-1, 1])
      for (let j = -3; j < 4; j++) box(10, yellow, s * 7.47, 10.73, z + j * 2.46, 0.34, 0.48, 0.39)
  }
  // Stepped accommodation, bridge wing glazing and catwalks.
  for (let level = 0; level < 5; level++) {
    const bottom = 10 + level * 3,
      w = [23, 21, 19, 17, 28][level],
      d = [32, 27, 24, 19, 10][level]
    const front = level === 4 ? -41 : -42 - level
    const z = front - d / 2
    for (let j = 0; j < 3; j++) {
      const k = bottom + j
      box(k, cream, 0, k + 0.5, z, w, 0.999, d)
      if (j === 0) box(k, iron, 0, k + 0.12, z, w + 1.5, 0.22, d + 1.7)
      if (j === 2) box(k, ivory, 0, k + 0.86, z, w + 1.4, 0.28, d + 1.4)
      if (j === 1) {
        const step = level === 4 ? 1.63 : 2.4
        for (let x = -w / 2 + 1; x < w / 2 - 0.46; x += step) {
          box(k, iron, x, k + 0.5, front + 0.05, step * 0.88, 1, 0.14)
          box(k, random() < 0.16 ? 0xe2bc72 : glass, x, k + 0.5, front + 0.132, step * 0.78, 0.86, 0.05)
        }
        for (const s of [-1, 1])
          for (let i = 1; i < d; i += 2.28) {
            box(k, iron, s * (w * 0.5 + 0.04), k + 0.55, front - i, 0.13, 0.8, 1.24)
            box(
              k,
              random() < 0.16 ? 0xefba64 : glass,
              s * (w * 0.5 + 0.12),
              k + 0.55,
              front - i,
              0.07,
              0.64,
              1.06
            )
          }
      }
    }
    for (const s of [-1, 1]) rails(bottom, s * (w / 2 + 0.64), front - d, d, bottom + 0.26)
  }
  // Hanging orange boats, aft working deck and striped funnel.
  for (const s of [-1, 1])
    for (const z of [-65, -48]) {
      part(13, new T.SphereGeometry(1, 18, 8).scale(1.24, 1.25, 5.5), 0xf45317, 13 * s, 13.66, z)
      box(13, ivory, s * 13, 14.44, z, 1.63, 0.66, 4.6)
      box(13, glass, s * 13.87, 14.45, z, 0.16, 0.31, 4.1)
      for (const j of [-3.3, 3.3]) {
        rod(12, cream, V(14.36 * s, 10, z + j), V(14.36 * s, 16, z + j), 0.155)
        rod(12, cream, V(14.36 * s, 16, z + j), V(12.1 * s, 16, z + j), 0.16)
      }
    }
  for (let k = 10; k < 25; k++) {
    const c = k < 13 ? cream : k < 16 ? black : k < 20 ? rust : k < 22 ? ivory : black
    part(
      k,
      new T.CylinderGeometry(4, 4, 0.999, 24).scale(1, 1, 1.42),
      c,
      0,
      k + 0.5,
      -81 - 0.12 * (k - 10)
    )
    for (let i = 0; i < 3; i++) box(k, steel, 4.08, k + 0.13 + i * 0.3, -82, 0.05, 0.049, 0.62)
    for (const s of [-1, 1]) box(k, iron, 4.06, k + 0.5, -82 + s * 0.32, 0.09, 1, 0.087)
  }
  for (let j = 0; j < 4; j++) {
    const x = j % 2 ? 1.45 : -1.45,
      z = j > 1 ? -85 : -81
    cyl(24, iron, x, 25.31, z, 1.36, 1.27)
    cyl(24, 0x080f12, x, 25.96, z, 1.16, 0.05)
  }
  for (let i = 0; i < 56; i++) {
    const x = random() * 16 - 8,
      z = -55 - random() * 16
    box(19, random() < 0.3 ? iron : cream, x, 20, z, 1.1 + random(), 1 + random(), 1.7)
  }
  for (const [base, z] of [
    [25, -47],
    [10, 75],
  ]) {
    const k = base
    cyl(k, cream, 0, base + 5.1, z, 0.26, 10.2)
    for (const j of [3, 6, 8]) {
      box(k, ivory, 0, base + j, z, 10 - j * 0.6, 0.21, 0.2)
      for (const s of [-1, 1]) {
        rod(k, steel, V(0, base + j - 2, z), V(s * (4 - j * 0.25), base + j, z))
        cyl(k, black, s * (4.65 - j * 0.29), base + j + 0.86, z, 0.06, 1.68)
      }
    }
    for (const s of [-1, 1]) rod(k, iron, V(s * 7, base, z), V(0, base + 9, z), 0.04)
    cyl(k, rust, 0, base + 10.2, z, 0.19, 0.49)
  }
  for (const [x, z, k, h, r] of [
    [1, 24, 13, 19, 6.3],
    [-4, -13, 12, 17, 4.7],
    [-6, -49, 25, 27, 2.2],
    [7, -48, 25, 27, 2.7],
  ]) {
    cyl(k, steel, x, h - 3, z, 0.81, 6)
    const pivot = new T.Group()
    pivot.position.set(x, h, z)
    pivot.rotation.set(0.28, x * 1.2, 0.71)
    levels[k + 4].add(pivot)
    const profile = Array.from(
      { length: 17 },
      (_, j) => new T.Vector2((j / 16) * r, r * 0.29 * (j / 16) ** 2)
    )
    const bowl = new T.Mesh(
      new T.LatheGeometry(profile, 40),
      new T.MeshStandardMaterial({ color: cream, side: T.DoubleSide })
    )
    pivot.add(bowl)
    const rim = new T.Mesh(new T.TorusGeometry(r, 0.105, 6, 40), dark)
    rim.rotation.x = Math.PI / 2
    rim.position.y = r * 0.29
    pivot.add(rim)
    pivot.updateMatrix()
    const local = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(pivot.matrix)
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6
      const v = local(Math.cos(a) * r, 0.29 * r, Math.sin(a) * r)
      rod(k, steel, local(0, -0.14, 0), v, 0.048)
      if (j % 3 === 0) rod(k, steel, v, local(0, 0.84 * r, 0), 0.067)
    }
    const p = local(0, 0.84 * r, 0)
    cyl(k, black, p.x, p.y, p.z, r * 0.079, 0.53)
  }
  for (const [i, parts] of geo.entries()) {
    if (!parts.length) continue
    const m = new T.Mesh(mergeGeometries(parts), metal)
    m.castShadow = m.receiveShadow = true
    levels[i].add(m)
    for (const g of parts) g.dispose()
  }
  return {
    group,
    update(t: number) {
      const { x, z, yaw } = track(t)
      group.rotation.y = yaw
      group.position.set(x, 0, z)
      levels.forEach((node, i) => {
        const { p, r } = offset(i - 4, t)
        node.position.copy(p)
        node.rotation.copy(r)
      })
    },
  }
}
