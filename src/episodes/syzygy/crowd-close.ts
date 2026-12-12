import * as T from 'three'
import { smooth } from '../../core/time.ts'
import { uniform, sleeve, grip } from '../human-computer/operator-body.ts'
import { portrait } from '../human-computer/operator-head.ts'
import { textiles } from '../human-computer/operator-flags.ts'
import { costume } from '../human-computer/operator-material.ts'
import { base, salt, witnessIndex, idOf, type Wave } from './crowd-motion.ts'

// The uniform was modelled standing. Its shoes, gaiters and trouser legs
// are individually closed parts. Split connected shells once at the knees
// to allow leg flexion in free fall without cutting through the skirt.
function tailor() {
  const g = uniform(),
    pos = g.getAttribute('position'),
    ix = g.index!.array
  const parts = Array.from({ length: 5 }, () => [] as number[])
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i)
  const root = (i: number) => {
    while (parent[i] !== i) i = parent[i]
    return i
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = root(ix[i])
    parent[root(ix[i + 1])] = a
    parent[root(ix[i + 2])] = a
  }
  const lo = new Float32Array(pos.count).fill(Infinity),
    hi = new Float32Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    const r = root(i),
      y = pos.getY(i)
    lo[r] = Math.min(lo[r], y)
    hi[r] = Math.max(hi[r], y)
  }
  for (let i = 0; i < ix.length; i += 3) {
    const r = root(ix[i])
    const limb = (hi[r] > 0.5 ? 1 : 3) + (pos.getX(r) > 0 ? 1 : 0)
    parts[lo[r] < 0.5 ? limb : 0].push(ix[i], ix[i + 1], ix[i + 2])
  }
  return parts.map((indices) => {
    const piece = new T.BufferGeometry().setIndex(indices)
    for (const [name, attribute] of Object.entries(g.attributes)) piece.setAttribute(name, attribute)
    return piece
  })
}

export function troupe(max: number) {
  const group = new T.Group(),
    cloth = costume(),
    flags = textiles(max)
  const batches: T.InstancedMesh[] = []
  const owners = new Map<T.InstancedMesh, number[]>()
  const push = (g: T.BufferGeometry, count = 1) => {
    const mesh = new T.InstancedMesh(g, cloth, max * count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
    owners.set(mesh, [])
    batches.push(mesh)
    return mesh
  }
  const [chest, ...legs] = tailor().map((g) => push(g))
  const heads = [0, 1, 2].map((k) => push(portrait(k)))
  const upper = push(sleeve(true), 2),
    lower = push(sleeve(false), 2)
  const hands = [push(grip(-1)), push(grip(1))]
  // Near-field occlusion under each sole dissipates over the first few
  // centimetres of lift, when the gap is still below the shadow-map bias.
  const feet = new T.InstancedMesh(
    new T.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: `varying vec2 p;varying float lift;
        void main(){
          p=position.xz;lift=max(0.,instanceMatrix[3].y);
          vec4 world=instanceMatrix*vec4(position,1.);
          world.y=.002;
          gl_Position=projectionMatrix*viewMatrix*world;
        }`,
      fragmentShader: `varying vec2 p;varying float lift;
        float sole(float s){
          vec2 q=p-vec2(s*.115,s*.039-.055);
          q/=vec2(.084,.151)+.63*lift;
          return exp(-dot(q,q));
        }
        void main(){
          float a=.77*(sole(-1.)+sole(1.))+.1*exp(-18.*dot(p,p));
          gl_FragColor=vec4(.017,.010,.004,a*exp(-14.*lift));
        }`,
    }),
    max
  )
  feet.frustumCulled = false
  feet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(flags.mesh, feet)
  const who: number[] = []
  const frame = new T.Matrix4(),
    bone = new T.Matrix4(),
    scratch = new T.Matrix4(),
    hip = new T.Matrix4()
  const from = new T.Vector3(),
    to = new T.Vector3(),
    elbow = new T.Vector3(),
    bend = new T.Vector3()
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3()
  const color = new T.Color(),
    warm = new T.Color()
  function section(a: T.Vector3, b: T.Vector3) {
    y.subVectors(b, a).normalize()
    x.set(1, 0, 0).addScaledVector(y, -y.x).normalize()
    z.crossVectors(x, y)
    return bone.makeBasis(x, y, z).setPosition(a)
  }
  function pivot(rx: number, rz: number, sx: number, sy: number, sz: number) {
    return bone
      .makeTranslation(sx, sy, sz)
      .multiply(scratch.makeRotationZ(rz))
      .multiply(scratch.makeRotationX(rx))
      .multiply(scratch.makeTranslation(-sx, -sy, -sz))
  }
  function begin() {
    who.length = 0
    feet.count = 0
    for (const m of batches) m.count = 0
  }
  function draw(i: number, center: T.Vector3, n: T.Vector3, w: Wave) {
    const { t, loose, float } = w
    const index = who.length
    who.push(i)
    base(i, center, n, w, frame)
    const add = (mesh: T.InstancedMesh, m: T.Matrix4, shade = color) => {
      owners.get(mesh)![mesh.count] = i
      mesh.setMatrixAt(mesh.count, m)
      mesh.setColorAt(mesh.count++, shade)
    }
    const seed = salt(i),
      main = i === witnessIndex
    const phase = (seed & 4095) * 0.013
    const wave = t * (1.7 + 0.33 * n.y) + phase
    const breath = Math.sin(t * 1.96 + phase)
    const look = 0.52 * smooth(5.2 + 1.2 * n.z, 10.6 + 0.8 * n.x, t) * (1 - loose * 0.68)
    const yaw = 0.12 * Math.sin(wave * 0.52) + 0.31 * float * Math.sin(0.88 * wave)
    const wear = 0.89 + 0.14 * n.z
    color.setRGB(wear, 0.98 * wear, 0.95 * wear)
    warm.setScalar(main ? 1.06 : 0.97 + n.x * 0.09)
    add(chest, frame)
    if (w.height < 0.32) feet.setMatrixAt(feet.count++, frame)
    bone
      .makeRotationY(yaw)
      .multiply(
        scratch.makeRotationX(0.048 + 0.03 * breath + look + 0.16 * loose * Math.sin(wave * 0.47))
      )
    bone.setPosition(0, 1.505 + 0.003 * breath, -0.006)
    add(heads[main ? 0 : (seed >>> 13) % 3], scratch.multiplyMatrices(frame, bone), warm)
    const black = !main && seed < 0
    for (let j = 0; j < 2; j++) {
      const side = j * 2 - 1,
        beat = wave + j * 2.13
      // Knees draw up alternately as the ground falls away.
      const thigh = float * (0.19 + 0.25 * Math.sin(beat))
      const flex = float * (0.47 + 0.36 * Math.sin(beat - 0.62))
      hip.multiplyMatrices(
        frame,
        pivot(
          thigh,
          side * (0.14 + 0.08 * Math.sin(beat * 0.72)) * float,
          0.094 * side,
          0.72,
          0.025 * side
        )
      )
      add(legs[j], hip)
      pivot(-flex, 0, 0.106 * side, 0.419, 0.03 * side)
      add(legs[2 + j], scratch.multiplyMatrices(hip, bone))
      const raised = Number(j === 0 ? black : !black)
      const tilt = raised ? 0.4 + 0.11 * side : 2.72
      const angle =
        tilt + 0.015 * breath + float * (0.31 * Math.sin(beat * 0.8) + (raised ? 0.43 : -0.62))
      const span = 0.146 + float * (0.127 + 0.094 * Math.sin(beat * 1.4))
      const reach = Math.min(
        0.55 - 0.06 * loose * (1 + Math.sin(beat + 0.74)),
        Math.sqrt(0.624 ** 2 - span ** 2)
      )
      from.set(side * 0.195, 1.405 + 0.003 * breath, 0)
      to.set(side * (0.195 + span), from.y + reach * Math.cos(angle), -reach * Math.sin(angle))
      // Fixed upper and lower arm lengths. The plane through a shoulder and
      // the hand rotates continuously as the pennant swings out of line.
      z.subVectors(to, from)
      const len = z.length(),
        along = (len * len + 0.306 ** 2 - 0.321 ** 2) / (2 * len)
      z.divideScalar(len)
      bend
        .set(side * 0.51, -0.52, 1)
        .addScaledVector(z, -bend.dot(z))
        .normalize()
      elbow
        .copy(from)
        .addScaledVector(z, along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, 0.306 ** 2 - along ** 2)))
      section(from, elbow)
      add(upper, scratch.multiplyMatrices(frame, bone))
      section(elbow, to)
      add(lower, scratch.multiplyMatrices(frame, bone))
      const incline =
        0.031 +
        3.029 * (1 - raised) +
        0.018 * breath +
        float * (0.49 * Math.sin(beat + 0.44) + (raised ? 0.47 : -0.74))
      bone.makeRotationX(-incline).multiply(scratch.makeRotationZ(-side * (0.025 + 0.33 * float)))
      bone.setPosition(to)
      scratch.multiplyMatrices(frame, bone)
      add(hands[j], scratch, warm)
      flags.put(2 * index + j, scratch, phase, t, raised)
    }
  }
  function finish() {
    group.visible = who.length > 0
    feet.visible = feet.count > 0
    if (feet.visible) feet.instanceMatrix.needsUpdate = true
    for (const mesh of batches) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    if (group.visible) flags.sync(who.length)
  }
  function hit(ray: T.Raycaster) {
    if (!group.visible) return
    for (const mesh of batches) mesh.computeBoundingSphere()
    flags.mesh.geometry.computeBoundingSphere()
    const h = ray.intersectObjects([...batches, flags.mesh], false)[0]
    if (!h) return
    const owner =
      h.object === flags.mesh
        ? who[Math.floor(h.face!.a / flags.verticesPerOperator)]
        : owners.get(h.object as T.InstancedMesh)![h.instanceId!]
    return { id: idOf(owner), distance: h.distance }
  }
  function dispose() {
    flags.dispose()
    feet.geometry.dispose()
    feet.material.dispose()
    feet.dispose()
    for (const m of batches) {
      m.geometry.dispose()
      m.dispose()
    }
    cloth.dispose()
    group.clear()
  }
  return { group, begin, draw, finish, hit, dispose }
}
