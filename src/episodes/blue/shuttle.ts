import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { mesh, v, place, solid, lit, rod, box, ball, flare, batch } from '../universe-647/craft.ts'

export function shuttlePosition(t: number) {
  if (t < 29) {
    const a = 0.038 * (t - 13)
    return v(143 * Math.sin(a), 143 * Math.cos(a) - 143, 0)
  }
  const u = 1 - smooth(29, 37.1, t)
  return v(-6 - u * 3, 1.76 + u * 22, -4 - 5 * u)
}

export function shuttle(scene: T.Scene, hull: T.Texture) {
  const g = place(scene, new T.Group())
  const pale = solid(0xe5edf1, 0.53, 0.74),
    dark = solid(0x202937, 0.47, 0.31),
    gold = solid(0xc07735, 0.43, 0.36),
    ice = lit(0xb8f4ff)
  hull.wrapS = hull.wrapT = T.RepeatWrapping
  hull.repeat.set(1.15, 0.98)
  pale.map = hull
  pale.bumpMap = hull
  pale.bumpScale = 0.11
  pale.roughnessMap = hull
  const skin = mesh(
    g,
    new T.LatheGeometry(
      [
        [0, -4.06],
        [0.66, -4.06],
        [0.84, -3.91],
        [0.87, -3.62],
        [1.02, -3.27],
        [1.13, -2.24],
        [1.16, -1],
        [1.24, 0.6],
        [1.22, 1.81],
        [1.06, 2.84],
        [0.86, 3.3],
        [0.52, 3.89],
        [0.19, 4.09],
        [0, 4.11],
      ].map((p) => new T.Vector2(...p)),
      40
    ),
    pale
  )
  skin.rotation.z = -Math.PI / 2
  skin.scale.z = 1.4
  const seam = (x: number, r: number, mat: T.Material, th = 0.035) => {
    const tor = mesh(g, new T.TorusGeometry(r, th, 8, 56), mat, v(x))
    tor.rotation.y = Math.PI / 2
    tor.scale.x = 1.401
  }
  seam(-3.67, 0.87, gold, 0.09)
  seam(-3.51, 0.91, dark)
  seam(-2.26, 1.13, dark, 0.022)
  seam(-2.15, 1.137, gold)
  seam(0.24, 1.24, dark, 0.024)
  seam(0.35, 1.24, gold, 0.041)
  const cabin = ball(g, dark, v(1.91, 0.67), 1, 46)
  cabin.scale.set(1.54, 0.87, 1.31)
  const glazing = solid(0x153552, 0.76, 0.08)
  glazing.emissive.set(0x051423)
  glazing.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 gleam=reflect(-normalize(vViewPosition),normal);
    float cloud=pow(max(0.,dot(gleam,normalize(vec3(-.53,.54,.28)))),5.);
    float edge=1.-max(0.,dot(normalize(vViewPosition),normal));
    outgoingLight+=vec3(.75,.84,.96)*(cloud*.37+.27*pow(edge,3.)) + vec3(.42,.68,.94)*exp(-12.*abs(gleam.y+.42))*.24;
    #include <opaque_fragment>
    `
    )
  }
  const windows = ball(g, glazing, v(1.95, 0.75), 1, 46)
  windows.scale.set(1.47, 0.85, 1.29)
  for (let i = 0; i < 3; i++) {
    const arch = mesh(
      g,
      new T.TorusGeometry(1.307, 0.042, 8, 44, Math.PI),
      dark,
      v(1.29 + i * 0.57, 0.72)
    )
    arch.rotation.y = Math.PI / 2
    arch.scale.set(i === 2 ? 0.957 : 1, 0.686 - i * 0.018, 1)
  }
  const antenna = place(g, new T.Group(), v(-2.61, 1, 0))
  rod(antenna, dark, v(), v(0, 0.99), 0.045)
  const dish = ball(antenna, pale, v(0, 1), 1, 28)
  dish.rotation.z = 0.43
  dish.scale.set(0.48, 0.114, 0.48)
  for (const x of [-2.66, 2.68]) {
    seam(x, x < 0 ? 1.085 : 1.096, dark, 0.023)
  }
  rod(g, dark, v(-4.14), v(-4.04), 0.51)
  rod(g, gold, v(-4.18), v(-4.12), 0.457)
  rod(g, dark, v(-4.23), v(-4.18), 0.391)
  rod(g, ice, v(-4.24), v(-4.23), 0.26)
  const prop: T.Group[] = []
  const flareLights: T.Sprite[] = []
  const tiles = batch(g, new T.BoxGeometry(), solid(0xffffff, 0.34), 430)
  for (const j of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const p = v(-1.76 + 0.328 * i, 0.23, j * (1.59 + 0.031 * i))
      ball(g, dark, p, 1, 18).scale.set(0.124, 0.148, 0.042)
      ball(g, ice, p.clone().add(v(0, 0, j * 0.018)), 1, 14).scale.set(0.078, 0.089, 0.041)
    }
    for (let k = 0; k < 7; k++) {
      const y = 0.47 + 0.067 * k
      for (let i = 0; i < 20; i++) {
        const x = -2.17 + i * 0.119,
          z = Math.sqrt((1.132 + i * 0.0056) ** 2 - y * y) * 1.397
        const c = (k * 17 + 31 * i) % 11 === 0 ? 0xb86929 : (i + k) % 3 === 0 ? 0x293847 : 0x515854
        tiles.put(
          v(x, y, j * z),
          v(0.107, 0.082, 0.048),
          new T.Color(c),
          v(j * Math.asin(y * 0.72), 0, 0)
        )
      }
    }
    for (let k = 0; k < 12; k++) {
      const x = 0.73 + k * 0.118
      const z = j * (1.733 - (0.021 * k) / 12)
      box(g, k % 4 === 0 ? gold : dark, v(x, 0.026, z), 0.082, 0.17, 0.026)
    }
    const a = place(g, new T.Group(), v(-1.14, -0.19, j * 2.27))
    box(a, dark, v(0.26, 0, -j * 0.65), 3.4, 0.44, 1.06)
    rod(a, pale, v(-2.31), v(1.29), 0.57, 0.36)
    rod(a, dark, v(-2.59), v(-2.23), 0.54, 0.52)
    rod(a, gold, v(-2.6), v(-2.49), 0.49)
    rod(a, dark, v(-2.63), v(-2.62), 0.44)
    rod(a, ice, v(-2.645), v(-2.64), 0.376)
    rod(a, dark, v(-2.656), v(-2.651), 0.295)
    rod(a, ice, v(-2.67), v(-2.659), 0.206)
    for (let i = 0; i < 12; i++) {
      const x = -1.84 + i * 0.156
      rod(a, i === 7 ? gold : dark, v(x), v(x + 0.036), 0.56 - 0.008 * i)
    }
    ball(a, pale, v(1.28), 0.36)
    const lamp = flare(a, v(-2.81), 2.6, 0x53bdff)
    flareLights.push(lamp)
    for (const x of [-2, 2]) {
      const pod = place(g, new T.Group(), v(x, -0.53, j * 0.94))
      rod(pod, dark, v(), v(0, -1.08, j * 0.38), 0.112, 0.069)
      rod(pod, pale, v(0.34), v(0, -0.88, j * 0.32), 0.052)
      box(pod, dark, v(0, -1.13, j * 0.38), 0.69, 0.13, 0.43)
      prop.push(pod)
    }
  }
  return {
    g,
    update(t: number) {
      const u = smooth(30, 34, t)
      g.position.copy(shuttlePosition(t))
      g.rotation.set(0, t >= 29 ? 0.51 : 0, t < 29 ? -0.038 * (t - 13) : 0)
      for (const leg of prop) leg.scale.setScalar(0.011 + 0.989 * u)
      for (const lamp of flareLights) lamp.material.opacity = 1 - u
      g.visible = t < 46 || t >= 57
    },
  }
}
