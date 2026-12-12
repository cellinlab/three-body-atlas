import * as T from 'three'
import { grip, sleeve, uniform } from './operator-body.ts'
import { portrait } from './operator-head.ts'
import { textiles } from './operator-flags.ts'
import { costume } from './operator-material.ts'

export interface Operator {
  x: number
  z: number
  seed: number
  black: number
  role?: number
}

export function operatorHeight(seed: number) {
  return 0.97 + (((Math.imul(seed, 747796405) + 2891336453) >>> 8) / 16777216) * 0.06
}

export function createOperators(capacity: number) {
  const group = new T.Group()
  const material = costume()
  const meshes: T.InstancedMesh[] = []
  function batch(geometry: T.BufferGeometry, multiplier = 1) {
    const mesh = new T.InstancedMesh(geometry, material, capacity * multiplier)
    mesh.count = 0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    meshes.push(mesh)
    group.add(mesh)
    return mesh
  }
  const owners: number[][] = [[], [], []]
  const trunk = batch(uniform())
  const heads = [0, 1, 2].map((k) => batch(portrait(k)))
  const upper = batch(sleeve(true), 2)
  const lower = batch(sleeve(false), 2)
  const hands = [batch(grip(-1)), batch(grip(1))]
  const flags = textiles(capacity)
  // Directional shadow maps lose the first few centimetres above the
  // ground to bias. A soft contact term darkens only the soil at the feet.
  const feet = new T.InstancedMesh(
    new T.PlaneGeometry(0.92, 0.98).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: `varying vec2 ground;
        void main(){
          ground=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position+vec3(0.,.002,0.),1.);
        }`,
      fragmentShader: `varying vec2 ground;
        float boot(float side){
          vec2 p=ground-vec2(.119*side,.039*side-.055);
          p.x+=.15*side*p.y;
          p/=vec2(.081,.164);
          return exp(-dot(p,p));
        }
        void main(){
          float shade=.69*(boot(1.)+boot(-1.))+.135*exp(-dot(ground,ground)*16.);
          gl_FragColor=vec4(.021,.013,.007,shade);
        }`,
    }),
    capacity
  )
  feet.frustumCulled = false
  feet.count = 0
  feet.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(feet, flags.mesh)
  const base = new T.Matrix4(),
    local = new T.Matrix4(),
    matrix = new T.Matrix4()
  const start = new T.Vector3(),
    target = new T.Vector3(),
    elbow = new T.Vector3()
  const direction = new T.Vector3(),
    bend = new T.Vector3(),
    normal = new T.Vector3()
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3()
  const vest = new T.Color(),
    face = new T.Color()
  function add(mesh: T.InstancedMesh, m: T.Matrix4, color: T.Color) {
    mesh.setMatrixAt(mesh.count, m)
    mesh.setColorAt(mesh.count++, color)
  }
  function section(mesh: T.InstancedMesh, a: T.Vector3, b: T.Vector3) {
    y.subVectors(b, a).normalize()
    x.set(1, 0, 0).addScaledVector(y, -y.x).normalize()
    z.crossVectors(x, y)
    local.makeBasis(x, y, z).setPosition(a)
    add(mesh, matrix.multiplyMatrices(base, local), vest)
  }
  function update(people: Operator[], t: number) {
    const n = Math.min(capacity, people.length)
    group.visible = n > 0
    if (!n) return
    for (const mesh of meshes) mesh.count = 0
    for (let i = 0; i < n; i++) {
      const p = people[i]
      const size = operatorHeight(p.seed)
      const key = (Math.imul(p.seed, 1664525) + 1013904223) >>> 0
      const tone = (key >>> 8) % 3
      const drift = p.seed * 2.3999632297
      const breath = Math.sin(t * 1.95 + drift)
      const wear = 0.74 + (0.35 * ((key >>> 3) % 113)) / 112
      const wind = p.x * 0.88 + p.z * 0.11 + Math.sin(drift) * 1.28
      const yaw = 0.047 * Math.sin(drift)
      base.makeRotationY(yaw).scale(normal.setScalar(size)).setPosition(p.x, 0, p.z)
      vest.setRGB(wear, wear * (0.93 + 0.09 * Math.cos(drift)), wear * (0.88 + 0.11 * Math.sin(drift)))
      face.setScalar(0.9 + 0.18 * Math.cos(drift))
      add(trunk, base, vest)
      feet.setMatrixAt(i, base)
      // The rear operator scans two raised inputs. Ease into each short
      // fixation instead of continuously sweeping through the midpoint.
      const reading = p.role === 2
      const glance = Math.tanh(Math.sin(t * 3.1 + drift) * 2.4)
      const watch = (reading ? 0.245 : 0.083) * glance + 0.036 * Math.sin(0.66 * t + drift)
      local
        .makeRotationY(watch)
        .multiply(matrix.makeRotationX((reading ? 0.263 : 0.072) + 0.034 * breath))
      local.setPosition(0, 1.505 + 0.003 * breath, -0.006)
      owners[tone][heads[tone].count] = i
      add(heads[tone], matrix.multiplyMatrices(base, local), face)
      for (let j = 0; j < 2; j++) {
        const side = j * 2 - 1
        const q = j === 0 ? p.black : 1 - p.black
        const arc = 4 * q * (1 - q)
        // Each forearm is solved from its hand and shoulder using a
        // constant pair of bone lengths. The elbow trails the signal.
        const angle = 2.72 * (1 - q) + q * (j === 0 ? 0.216 : 0.49) + 0.009 * breath
        const reach = 0.58 + q * (j === 0 ? -0.048 : 0.003)
        start.set(0.195 * side, 1.405 + 0.004 * breath, 0)
        target.set(
          side * (0.341 - 0.125 * arc),
          start.y + reach * Math.cos(angle),
          -reach * Math.sin(angle)
        )
        direction.subVectors(target, start)
        const length = direction.length()
        direction.divideScalar(length)
        const along = (length * length + 0.306 ** 2 - 0.321 ** 2) / (2 * length)
        bend.set(side * (0.52 - 0.45 * arc), -0.55, 1)
        bend.addScaledVector(direction, -bend.dot(direction)).normalize()
        elbow
          .copy(start)
          .addScaledVector(direction, along)
          .addScaledVector(bend, Math.sqrt(Math.max(0, 0.306 ** 2 - along ** 2)))
        section(upper, start, elbow)
        section(lower, elbow, target)
        // The closed hand, pole and cloth share this transform. The two
        // grips travel on separate arcs even when both flags are in transit.
        const incline = 0.031 + 3.029 * (1 - q) + 0.012 * Math.sin(wind + t * 2.6)
        local.makeRotationX(-incline).multiply(matrix.makeRotationZ(-side * (0.025 + 0.14 * arc ** 3)))
        local.setPosition(target)
        matrix.multiplyMatrices(base, local)
        add(hands[j], matrix, face)
        flags.put(i * 2 + j, matrix, wind, t, q)
      }
    }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    feet.count = n
    feet.instanceMatrix.needsUpdate = true
    flags.sync(n)
  }
  function dispose() {
    feet.geometry.dispose()
    feet.material.dispose()
    feet.dispose()
    flags.dispose()
    for (const mesh of meshes) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    material.dispose()
    group.clear()
  }
  // On a click, intersect the rendered cloth, hands and bodies themselves.
  // Per-instance transforms change every frame, so refresh bounds on demand.
  function hit(ray: T.Raycaster) {
    if (!group.visible) return
    flags.mesh.geometry.computeBoundingSphere()
    for (const mesh of meshes) mesh.computeBoundingSphere()
    const h = ray.intersectObjects([...meshes, flags.mesh], false)[0]
    if (!h) return
    const mesh = h.object as T.InstancedMesh
    const head = heads.findIndex((m) => m === mesh),
      i = h.instanceId ?? 0
    const owner =
      h.object === flags.mesh
        ? Math.floor(h.face!.a / flags.verticesPerOperator)
        : head >= 0
        ? owners[head][i]
        : mesh === upper || mesh === lower
        ? Math.floor(i / 2)
        : i
    return { owner, distance: h.distance }
  }
  return { group, update, hit, dispose }
}
