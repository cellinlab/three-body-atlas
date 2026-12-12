import * as T from 'three'
import { randomSource } from '../../core/time.ts'
import { entries, v, spin } from './camera'
const tau = Math.PI * 2
export function habitats(scene: T.Scene, hull: T.Texture, asia: T.Group) {
  const dark = new T.MeshStandardMaterial({ color: 0x30384b, metalness: 0.59, roughness: 0.32 })
  const alloy = new T.MeshStandardMaterial({
    color: 0xcfced5,
    map: hull,
    bumpMap: hull,
    bumpScale: 0.094,
    metalness: 0.5,
    roughness: 0.43,
  })
  const amber = new T.MeshStandardMaterial({ color: 0xc0753c, metalness: 0.53, roughness: 0.31 })
  const cyan = new T.MeshBasicMaterial({ color: 0x8cffff })
  const yellow = new T.MeshBasicMaterial({ color: 0xffca71 })
  const rim = (r: number, t: number) => new T.TorusGeometry(r, t, 8, 128)
  const drum = (r: number, h: number, r2 = r) =>
    new T.CylinderGeometry(r, r2, h, 128).rotateX(Math.PI / 2)
  const add = (root: T.Group, geometry: T.BufferGeometry, m: T.Material, z: number) => {
    const mesh = new T.Mesh(geometry, m)
    mesh.position.z = z
    root.add(mesh)
    return mesh
  }
  hull.wrapS = hull.wrapT = T.RepeatWrapping
  hull.anisotropy = 5
  hull.repeat.set(3, 5)
  const section = new T.Group()
  section.name = 'asia'
  asia.add(section)
  const body = add(section, drum(4.16, 45.11), alloy, 0)
  const mainBand = rim(4.23, 0.144),
    secondaryBand = rim(4.19, 0.062),
    tiny = rim(4.285, 0.013)
  for (let i = -9; i <= 9; i++) {
    add(section, mainBand, i % 6 === 0 ? amber : dark, i * 2.395)
    add(section, secondaryBand, dark, i * 2.395 + 0.213)
    add(section, tiny, i % 3 === 0 ? yellow : cyan, i * 2.395 + 0.098)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      add(
        section,
        rim(3.99 - i * 0.33, i % 2 === 0 ? 0.147 : 0.037),
        i % 5 === 0 ? amber : dark,
        s * 22.64
      )
    for (let i = 0; i < 3; i++)
      add(section, rim(3.71 - i * 0.995, 0.024), i === 1 ? cyan : yellow, s * 22.69)
    add(section, drum(0.81, 0.39), dark, s * 22.72)
    add(section, drum(0.48, 0.41), amber, s * 22.78)
    add(section, drum(0.4, 0.61), dark, s * 22.84)
    add(section, rim(0.37, 0.026), cyan, s * 23.16)
  }
  const r = randomSource(11122)
  const modules = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ metalness: 0.46, roughness: 0.39 }),
    12100
  )
  const lamps = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 12100)
  const temp = new T.Object3D()
  section.add(modules, lamps)
  let n = 0
  const palette = [0x7e878c, 0x9a795d, 0x31374a, 0xafb1b8, 0x484c55, 0x2d3440, 0x696665]
  function brick(a: number, z: number, h: number, w: number, d: number, radius: number) {
    const y = radius + h / 2
    temp.position.set(y * Math.cos(a), y * Math.sin(a), z)
    temp.rotation.z = a
    temp.scale.set(h, w, d)
    temp.updateMatrix()
    modules.setMatrixAt(n, temp.matrix)
    modules.setColorAt(n, new T.Color(palette[Math.floor(palette.length * r())]))
    temp.position.set((radius + h + 0.003) * Math.cos(a), (radius + h + 0.003) * Math.sin(a), z)
    temp.scale.set(0.009, 0.012, Math.min(0.02 + 0.16 * r() ** 4, d))
    temp.updateMatrix()
    lamps.setMatrixAt(n, temp.matrix)
    lamps.setColorAt(n++, new T.Color(r() > 0.86 ? 0x8fffff : 0xffc76a))
  }
  for (let i = 0; i < 112; i++)
    for (let j = -44; j <= 44; j++) {
      const d = i % 14 === 0 ? 0.35 : 0.064 + r() ** 6 * 0.51
      brick((i * tau) / 112, j * 0.497, d, 0.047 + r() * 0.141, 0.09 + r() * 0.31, 4.14)
    }
  for (let i = 0; i < 18; i++)
    for (let j = -4; j <= 4; j++) brick((i * tau) / 18, j * 4.7, 0.185, 0.166, 4.64, 4.213)
  modules.count = lamps.count = n
  // The aft end has eight isolated drive bells; the opposite end is a docking hub.
  for (let j = 0; j < 8; j++) {
    const port = new T.Group()
    port.position.set(2.8 * Math.cos((j * tau) / 8), 2.8 * Math.sin((j * tau) / 8), -22.8)
    section.add(port)
    add(port, drum(0.24, 0.82, 0.46), dark, -0.28)
    add(port, rim(0.43, 0.04), amber, -0.7)
    add(port, drum(0.36, 0.083), cyan, -0.706)
  }
  // Relief around the receiving port gives scale to the rotating habitat.
  const dock = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.41, metalness: 0.46 }),
    2940
  )
  section.add(dock)
  for (let i = 0; i < dock.count; i++) {
    const a = tau * r(),
      d = 0.84 + 3.213 * r(),
      h = 0.04 + r() ** 3 * 0.28
    temp.rotation.z = a
    temp.position.set(d * Math.cos(a), d * Math.sin(a), 22.54 + h * 0.5)
    temp.scale.set(0.04 + 0.19 * r(), 0.032 + 0.083 * r(), h)
    temp.updateMatrix()
    dock.setMatrixAt(i, temp.matrix)
    dock.setColorAt(i, new T.Color(palette[Math.floor(r() * palette.length)]))
  }
  const orbs: T.Mesh[] = []
  const groups: T.Group[] = []
  const ringShape = rim(1, 0.026),
    lineShape = rim(1.024, 0.005)
  const standard = new T.SphereGeometry(1, 56, 40)
  for (let i = 1; i < 26; i++) {
    const h = new T.Group()
    h.name = 'station:' + i
    const rad = i === 1 ? 10 : 4.7 + r() * 4.33
    const ratio = i === 1 ? 1 : 1.1 + r() * 1.3
    h.position.copy(entries[i])
    h.rotation.set((r() - 0.5) * 1.4, (r() - 0.5) * 1.2, r() * 2)
    h.scale.setScalar(rad)
    groups.push(h)
    scene.add(h)
    const orb = add(h, standard, alloy, 0)
    orb.scale.set(1, 1, ratio)
    orbs.push(orb)
    for (let j = -3; j <= 3; j++) {
      const s = Math.sqrt(1 - (j * 0.284) ** 2)
      const band = add(h, ringShape, j === 0 ? amber : dark, j * 0.284 * ratio)
      band.scale.setScalar(s)
      add(h, lineShape, j === 0 ? cyan : yellow, j * 0.284 * ratio).scale.setScalar(s)
    }
    if (i !== 1) continue
    for (const s of [-1, 1]) {
      for (const d of [0.315, 0.278, 0.24, 0.181, 0.152, 0.129, 0.087, 0.061]) {
        const z = s * Math.sqrt(1 - d * d)
        add(h, rim(d, 0.013), dark, z)
        add(h, rim(d, 0.0026), d < 0.17 ? cyan : yellow, z + s * 0.014)
      }
      add(h, drum(0.078, 0.092), dark, s * 1.032)
      add(h, rim(0.063, 0.006), cyan, s * 1.08)
    }
    for (const s of [-1, 1])
      for (const j of [0.042, 0.052, 0.062, 0.071]) {
        add(h, ringShape, dark, s * j).scale.setScalar(1.023)
        add(h, lineShape, s === 1 ? cyan : yellow, s * j).scale.setScalar(1.025)
      }
    const panels = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.34, metalness: 0.36 }),
      14200
    )
    const beacons = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 14200)
    h.add(panels, beacons)
    for (let j = 0; j < panels.count; j++) {
      const a = ((j % 200) * tau) / 200,
        b = Math.PI * 0.85 * (Math.floor(j / 200) / 70 - 0.5)
      const p = v(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b))
      const f = 0.005 + r() ** 7 * 0.034
      temp.position.copy(p).multiplyScalar(1 + f * 0.5)
      temp.rotation.set(0, -b, a, 'ZYX')
      temp.scale.set(f, 0.018 * Math.cos(b), 0.014 + r() * 0.021)
      temp.updateMatrix()
      panels.setMatrixAt(j, temp.matrix)
      panels.setColorAt(j, new T.Color(palette[Math.floor(r() * palette.length)]))
      temp.position.copy(p).multiplyScalar(1 + f)
      temp.scale.set(0.002, 0.0024, 0.003 + 0.014 * r())
      temp.updateMatrix()
      beacons.setMatrixAt(j, temp.matrix)
      beacons.setColorAt(j, new T.Color(r() < 0.43 ? 0xffc35a : 0x97d9ff))
    }
  }
  return {
    body,
    section,
    orbs,
    update(t: number) {
      asia.rotation.z = spin(t)
      for (const [i, o] of groups.entries())
        o.rotation.z = (i + 0.9) * 1.82 + t * Math.sqrt(0.00981 / o.scale.x)
    },
  }
}
