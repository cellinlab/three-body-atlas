import * as T from 'three'
import { vesselGeometry } from './vessel.ts'
import { spectacle } from './lights.ts'
import { count, positions, events, variantOf, vesselPosition, probePosition } from './layout.ts'
export { columns, rows, count, shipAt, departure, eventTime } from './layout.ts'

function plated(detail: number, variant: number) {
  const geo = vesselGeometry(detail > 0, variant, detail === 2)
  const { position: p, normal: n } = geo.attributes
  const uvs = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const width = Math.abs(n.getX(i)),
      height = Math.abs(n.getY(i))
    const end = Math.abs(n.getZ(i)) > Math.max(width, height)
    uvs.push((end ? x : z) * 1.88 + 0.43, (height > width && !end ? x : y) * 2.25 + 0.42)
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  return geo
}

export function createFleet(hull: T.Texture) {
  hull.wrapS = hull.wrapT = T.RepeatWrapping
  hull.colorSpace = T.SRGBColorSpace
  hull.anisotropy = 8
  const { group, uniforms } = spectacle(positions, events)
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    map: hull,
    bumpMap: hull,
    bumpScale: 0.00075,
    roughness: 0.44,
    metalness: 0.41,
  })
  paint.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localHull;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localHull=position;'
      )
    shader.fragmentShader =
      'varying vec3 localHull;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        // Tight views resolve a finer layer of service hatches and joints.
        float micro=1.-smoothstep(.001,.004,length(fwidth(vMapUv)));
        vec3 detail=texture2D(map,vMapUv*vec2(7.,5.)+.23).rgb;
        diffuseColor.rgb*=mix(vec3(1.),.77+.65*detail,.78*micro);
      `
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance += max(vColor.rgb - 1.0, 0.0) * 0.32;'
        )
        .replace(
          '#include <opaque_fragment>',
          `
        // Concentric baffles around a recessed luminous aperture.
        if(localHull.z>.495 && vColor.b>2.0) {
          vec2 p=vec2(abs(localHull.x)-.095,localHull.y)/.036;
          float r=length(p);
          float a=atan(p.y,p.x);
          float ring=exp(-abs(r-.72)*51.)+.36*exp(-abs(r-.92)*64.);
          float glow=exp(-r*r*6.);
          float strips=.46+.54*smoothstep(-.35,.1,sin(a*36.));
          vec3 core=vec3(.08,.38,1.)*(.055+.23*strips+ring*(.6+strips*2.0));
          core+=vec3(.16,.72,1.94)*glow*2.6+vec3(2.4,3.,3.3)*pow(glow,4.);
          core+=vec3(.02,.33,.92)*exp(-abs(r-.53+.009*sin(a*13.))*47.);
          outgoingLight=core;
        }
        #include <opaque_fragment>
      `
        )
  }
  const batches = [0, 1, 2].map((tier) =>
    [0, 1, 2].map((variant) => {
      const b = new T.InstancedMesh(plated(tier, variant), paint, [Math.ceil(count / 3), 36, 4][tier])
      b.castShadow = b.receiveShadow = tier === 2
      b.frustumCulled = false
      group.add(b)
      return b
    })
  )
  const key = new T.DirectionalLight(0xffead5, 7.3)
  key.position.set(-0.9, 0.82, -0.33)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -0.65,
    right: 0.65,
    top: 0.65,
    bottom: -0.65,
    near: 0.1,
    far: 4,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.0007
  key.shadow.bias = -0.00012
  key.shadow.autoUpdate = false
  key.shadow.intensity = 0.9
  group.add(key.target)
  const fill = new T.DirectionalLight(0x91c6ff, 1.86)
  fill.position.set(1, 0.42, 0.25)
  const back = new T.DirectionalLight(0xb9d9ff, 1.2)
  back.position.set(-0.4, -0.45, 0.6)
  group.add(key, fill, back, new T.HemisphereLight(0xd9e8ff, 0x624231, 1.08))
  const trailData = new Float32Array(60 * 3)
  const trailGeo = new T.BufferGeometry()
  trailGeo.setAttribute('position', new T.BufferAttribute(trailData, 3))
  const trail = new T.Line(
    trailGeo,
    new T.LineBasicMaterial({ color: 0xb0e1ff, transparent: true, opacity: 0.78 })
  )
  trail.frustumCulled = false
  const flash = new T.PointLight(0xff993b, 12, 8)
  const matrix = new T.Matrix4(),
    frustum = new T.Frustum(),
    bound = new T.Sphere(new T.Vector3(), 0.58)
  group.add(trail, flash)
  const distance = new Float32Array(count)
  const levels = new Int8Array(count)
  let live = 0
  const near: number[] = []
  const temp = new T.Vector3()
  function update(
    t: number,
    camera: T.PerspectiveCamera,
    pixelHeight: number,
    selected = -1,
    reflection = false
  ) {
    uniforms.time.value = t
    uniforms.pixels.value = pixelHeight
    uniforms.probe.value = reflection ? 1 : 0
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    )
    live = 0
    levels.fill(-1)
    near.length = 0
    for (const batch of batches) for (const b of batch) b.count = 0
    for (let i = 0; i < count; i++) {
      if (t >= events[i]) continue
      const p = vesselPosition(i, t, bound.center)
      live++
      if (!reflection && i !== selected && !frustum.intersectsSphere(bound)) continue
      levels[i] = 0
      const d = (distance[i] = p.distanceToSquared(camera.position))
      if (i === selected || d < (reflection ? 100 : 250)) near.push(i)
    }
    near.sort((a, b) => (a === selected ? -1 : b === selected ? 1 : distance[a] - distance[b]))
    for (let k = 0; k < Math.min(36, near.length); k++) {
      const i = near[k]
      levels[i] = k < 4 && (i === selected || distance[i] < 10) ? 2 : 1
    }
    const chief = near[0]
    const shadow = chief !== undefined && levels[chief] === 2 && !reflection
    if (shadow) {
      const pos = vesselPosition(chief, t, temp)
      key.shadow.needsUpdate = !key.shadow.map || !key.target.position.equals(pos)
      key.target.position.copy(pos)
      key.position.set(-0.9, 0.82, -0.33).add(pos)
    }
    for (let i = 0; i < count; i++) {
      if (levels[i] < 0) continue
      const batch = batches[levels[i]][variantOf(i)]
      const p = vesselPosition(i, t, temp)
      matrix.makeTranslation(p.x, p.y, p.z)
      batch.setMatrixAt(batch.count++, matrix)
    }
    for (const batch of batches) for (const b of batch) b.instanceMatrix.needsUpdate = true
    trail.visible = flash.visible = t >= 34 && t < 57.95
    if (trail.visible) {
      for (let i = 0; i < 60; i++)
        probePosition(t - 0.0005 - i * 0.0016, temp).toArray(trailData, i * 3)
      trailGeo.attributes.position.needsUpdate = true
      probePosition(t, flash.position).y += 0.65
    }
  }
  // Ray-test one original geometry instead of expanding all instances.
  const proxy = batches[2].map((batch) => new T.Mesh(batch.geometry, paint))
  function surface(caster: T.Raycaster, index: number, time: number) {
    const body = proxy[variantOf(index)]
    vesselPosition(index, time, body.position)
    body.updateMatrixWorld()
    return caster.intersectObject(body, false)[0] ?? null
  }
  return { group, update, surface, level: (i: number) => levels[i], liveCount: () => live }
}
