import * as T from 'three'
import { Works, patina, type P, tau } from '../human-computer/architecture-mesh.ts'
import { palace } from '../human-computer/architecture-palace.ts'
import { drift, rise, sunAxis, air } from './physics.ts'
import { smooth } from '../../core/time.ts'
import { terrace, floor } from './monument-terrace.ts'
import { armillary, cradle } from './monument-instrument.ts'
import { staff, silk } from './monument-silks.ts'
export { relic } from './monument-instrument.ts'

const iron = 0x282728,
  lacquer = 0xa2321d,
  basalt = 0x675b4c,
  gold = 0xc49750,
  slate = 0x414348

// Separate the timber frame and the two courses of eaves at their joinery.
// Both episodes share the same dimensions and bracket detail of the hall.
function palaceParts() {
  const parts = [new Works(), new Works(), new Works()]
  const section = (h: number) => parts[h >= 19.19 ? 2 : h >= 17.27 ? 1 : 0]
  class Hall extends Works {
    box(...args: Parameters<Works['box']>) {
      section(args[1]).box(...args)
    }
    rod(...args: Parameters<Works['rod']>) {
      section(Math.min(args[0][1], args[1][1]) + 0.052).rod(...args)
    }
    face(...args: Parameters<Works['face']>) {
      section(Math.min(args[0][1], args[1][1], args[2][1])).face(...args)
    }
  }
  palace(new Hall())
  return parts.map((part, i) => {
    const h = [15.22, 18.48, 20.22][i]
    return { geo: part.geometry().translate(0, -h, -5.28), y: h + 10 }
  })
}

// Paired que towers: tapered masonry shafts, a small gallery above a
// projecting stone stringcourse, and copper finials on the tile roof.
function gatehouse() {
  const b = new Works()
  b.box(0, 0.206, 0, 2.97, 0.412, 2.97, basalt, 1, 0.127)
  b.box(0, 0.546, 0, 2.91, 0.272, 2.91, iron, 1, 0.1)
  for (let i = 0; i < 9; i++) {
    const w = 2.65 - 0.078 * i
    b.box(0, 0.695 + 0.269 + i * 0.552, 0, w, 0.542, w, 0x90785b, 0.83 + 0.22 * b.rand(), 0.039)
  }
  for (const s of [-1, 1]) {
    b.box(0, 3.08, 1.163 * s, 0.53, 3.89, 0.153, iron)
    for (let j = 0; j < 11; j++) b.box(0, 1.43 + j * 0.328, 1.253 * s, 0.268, 0.064, 0.044, gold, 0.79)
  }
  for (const [h, w, c] of [
    [5.733, 2.38, iron],
    [5.896, 2.62, basalt],
    [6.06, 2.91, gold],
    [6.21, 3.05, iron],
  ]) {
    b.box(0, h, 0, w, 0.157, w, c)
  }
  b.box(0, 7.71, 0, 1.66, 2.891, 1.66, iron)
  for (const x of [-1.11, 0, 1.11])
    for (const z of [-1.11, 0, 1.11]) {
      if (!x && !z) continue
      b.rod([x, 6.27, z], [x, 8.77, z], 0.14, lacquer, 8, 0.111)
      for (const h of [6.32, 6.56, 8.35]) {
        b.rod([x, h, z], [x, h + 0.081, z], 0.169, gold, 8)
      }
      for (let i = 0; i < 3; i++) {
        b.box(x, 8.48 + i * 0.134, z, 0.55 + i * 0.219, 0.125, 0.229, lacquer)
        b.box(x, 8.54 + i * 0.134, z, 0.193, 0.125, 0.55 + i * 0.219, basalt)
      }
    }
  b.box(0, 8.95, 0, 3.54, 0.225, 3.54, iron)
  for (let i = 0; i < 4; i++) {
    const angle = (i * tau) / 4
    const p = (u: number, v: number): P => {
      const r = 0.16 + (1 - v) * 2.18
      const h = 8.97 + 1.77 * v * (0.61 + 0.39 * v) + 0.39 * u ** 6 * (1 - v) ** 2
      return [
        r * (u * Math.cos(angle) + Math.sin(angle)),
        h,
        r * (Math.cos(angle) - u * Math.sin(angle)),
      ]
    }
    for (let j = 0; j < 20; j++) {
      const s = -1 + j * 0.1
      for (let k = 0; k < 5; k++) {
        const v = 0.2 * k,
          a = p(s, v),
          b1 = p(s + 0.1, v),
          c = p(s + 0.1, v + 0.2),
          d = p(s, v + 0.2)
        b.face(a, b1, c, d, slate, 0.87 + 0.26 * b.rand())
        if (j % 2 === 0) b.rod(a, d, j === 0 ? 0.091 : 0.046, j === 0 ? iron : basalt, 6, 0.034, false)
      }
      b.rod(p(s, 0), p(s + 0.1, 0), 0.079, iron, 6)
      b.rod(p(s, 0.008), p(s + 0.1, 0.008), 0.044, gold, 6)
    }
    const h = p(-1, 0)
    b.rod(h, [h[0] * 1.06, h[1] + 0.45, h[2] * 1.06], 0.14, gold, 8, 0.037)
  }
  b.rod([0, 10.66, 0], [0, 11.01, 0], 0.321, iron, 12, 0.205)
  b.rod([0, 11.01, 0], [0, 11.65, 0], 0.22, gold, 10, 0.008)
  return b.geometry().translate(0, -5.74, 0)
}

function railing() {
  const b = new Works()
  b.box(0, 0.11, 0, 1.71, 0.22, 0.29, basalt)
  b.box(0, 0.656, 0, 1.71, 0.105, 0.124, iron)
  b.box(0, 0.91, 0, 1.71, 0.137, 0.152, basalt)
  b.box(-0.85, 0.561, 0, 0.195, 1.12, 0.219, basalt, 1, 0.019)
  b.box(-0.85, 1.112, 0, 0.251, 0.145, 0.269, gold, 1, 0.047)
  for (const x of [-0.54, -0.29, 0, 0.29, 0.54]) {
    b.box(x, 0.396, 0, 0.092, 0.432, 0.107, basalt)
  }
  return b.geometry().translate(0, -0.54, 0)
}

type Anchor = [number, number, number, number, number?, number?]

export function createMonument() {
  const group = new T.Group()
  group.name = '观象台'
  const base = terrace()
  const map = patina()
  const wood = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    roughness: 0.79,
    bumpMap: map,
    bumpScale: 0.011,
  })
  const bronze = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    side: T.DoubleSide,
    metalness: 0.49,
    roughness: 0.32,
    bumpMap: map,
    bumpScale: 0.0035,
  })
  // Mineral bloom on the bronze. The shader uses local positions so the
  // oxidation pattern travels with the moving instrument throughout flight.
  const daylight = { value: 1 }
  const sunshine = { value: sunAxis(0) }
  bronze.onBeforeCompile = (shader) => {
    shader.uniforms.daylight = daylight
    shader.uniforms.sunshine = sunshine
    shader.vertexShader =
      'varying vec3 copper;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n copper=position;'
      )
    shader.fragmentShader =
      'varying vec3 copper;uniform float daylight;uniform vec3 sunshine;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 plane=copper.xy+vec2(.378,.737)*copper.z;
      float fleck=texture2D(map,plane*.31).r;
      float tarnish=texture2D(map,plane*1.28).r;
      float pits=texture2D(map,plane*5.32).r;
      float verdigris=smoothstep(.732,.904,.64*fleck+.22*tarnish+.14*pits);
      diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.035,.201,.167),.67*verdigris);
      diffuseColor.rgb*=max(.32,.15+.59*fleck+.27*tarnish+.389*pits);
      diffuseColor.rgb+=vec3(.118,.054,.016)*smoothstep(.811,.91,pits);
    `
      )
    // Approximate the very broad glint of the horizon on polished bronze.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 env=reflect(-normalize(vViewPosition),normal);
      vec3 refl=inverseTransformDirection(env,viewMatrix);
      float horizon=exp(-abs(refl.y-.12)*4.);
      float star=pow(max(0.,dot(refl,sunshine)),15.);
      vec3 sky=mix(vec3(.14,.052,.011),vec3(.09,.17,.34),smoothstep(.04,.46,refl.y));
      sky+=vec3(.59,.31,.094)*horizon;
      float crisp=clamp(1.04-verdigris*.73+.8*(pits-.64),.0,1.);
      vec3 gloss=sky*daylight+vec3(1.,.78,.36)*star;
      outgoingLight+=gloss*(diffuseColor.rgb+.036)*crisp;
      #include <opaque_fragment>
    `
    )
  }
  const frame = armillary(bronze)
  group.add(base.mesh, frame.cage)
  const flowing = silk()
  const stepped: T.InstancedMesh[] = []
  const animators: ((t: number) => void)[] = []
  const pos = new T.Vector3(),
    rot = new T.Quaternion(),
    yaw = new T.Quaternion(),
    m = new T.Matrix4(),
    scale = new T.Vector3(),
    path = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)

  function pieces(
    geo: T.BufferGeometry,
    material: T.Material,
    anchors: Anchor[],
    angular: number,
    bias = 0.235
  ) {
    const mesh = new T.InstancedMesh(geo, material, anchors.length)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    stepped.push(mesh)
    group.add(mesh)
    const motion = anchors.map(([x, y, z, release, size = 1, angle = 0], i) => {
      const a = 2.57 * (i + 0.2) + x + 0.42 * z
      const axis = new T.Vector3(Math.cos(a), 0.42, Math.sin(a)).normalize()
      const spread = new T.Vector3(
        0.167 * x + 0.45 * Math.sin(a),
        0.045 * Math.cos(a),
        0.167 * z + 0.43 * Math.sin(2 * a)
      )
      return { x, y, z, release, size, angle, axis, spread }
    })
    animators.push((t) => {
      for (let i = 0; i < motion.length; i++) {
        const { x, y, z, release, size, angle, axis, spread } = motion[i]
        const dt = Math.max(0, t - release)
        const h = rise(t, release)
        const turn = dt * smooth(1.36, 9.6, dt)
        pos
          .set(x, y, z)
          .add(drift(h, path))
          .addScaledVector(spread, bias * dt ** 1.52)
        rot.setFromAxisAngle(axis, turn * angular).multiply(yaw.setFromAxisAngle(up, angle))
        mesh.setMatrixAt(i, m.compose(pos, rot, scale.setScalar(size)))
      }
      mesh.computeBoundingSphere()
      mesh.instanceMatrix.needsUpdate = true
    })
    return mesh
  }
  pieces(cradle().translate(0, -2.3, 0), bronze, [[0, 25.3, 2.8, 21.65]], 0.086)
  for (const [i, { geo, y }] of palaceParts().entries())
    pieces(geo, wood, [[0, y, -6.58, 21.62 - 0.97 * i]], 0.024 + i * 0.017, 0.128)
  const gates: Anchor[] = [],
    fetes: Anchor[] = [],
    rails: Anchor[] = []
  for (const s of [-1, 1]) {
    for (const z of [-1, 1])
      gates.push([22.27 * s, floor * 3 + 5.74, 22.27 * z, 22.38 + 0.31 * z + 0.19 * s])
    fetes.push([s * 9.15, 23, 8.73, 19.89 + 0.17 * s])
    for (let j = 0; j <= 4; j += 2) {
      fetes.push([s * 5.32, floor * (j + 1), 28.37 - j * 3.05, 23.82 - 0.47 * j + 0.11 * s, 0.64])
      fetes.push([s * (28.37 - j * 3.05), floor * (j + 1), 0.11, 23.25 - 0.44 * j + 0.08 * s, 0.68])
    }
    for (let j = -6; j <= 6; j++) {
      const u = j * 1.71
      if (s < 0 || Math.abs(j) > 2) rails.push([u, 23.54, s * 11.11, 21.6 + 0.44 * Math.sin(3 * j + s)])
      rails.push([11.11 * s, 23.54, u, 21.65 + 0.31 * Math.sin(j + 3 * s), 1, Math.PI * 0.5])
    }
  }
  pieces(gatehouse(), wood, gates, 0.097, 0.318)
  pieces(railing(), wood, rails, 0.18)
  pieces(staff(), wood, fetes, 0.089)
  const fabric = pieces(flowing.fabric, flowing.material, fetes, 0.089)
  fabric.customDepthMaterial = flowing.depth
  return {
    group,
    update(t: number) {
      daylight.value = air(t)
      sunshine.value.copy(sunAxis(t))
      base.update(t)
      frame.update(t)
      flowing.update(t)
      for (const animate of animators) animate(t)
    },
    dispose() {
      for (const mesh of stepped) mesh.dispose()
      group.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose()
      })
      base.dispose()
      flowing.dispose()
      flowing.material.dispose()
      bronze.dispose()
      wood.dispose()
      map.dispose()
      group.clear()
    },
  }
}
