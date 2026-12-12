import * as T from 'three'
import { pivot, v } from './camera.ts'
import { smooth } from '../../core/time.ts'

// 24-cell: all permutations of (±1, ±1, 0, 0) and all 96 edges of length √2.
const points: number[][] = []
for (let i = 0; i < 4; i++)
  for (let j = i + 1; j < 4; j++)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const q = [0, 0, 0, 0]
        q[i] = a
        q[j] = b
        points.push(q)
      }
const edges: number[][] = []
const connected = (i: number, j: number) =>
  points[i].reduce((sum, v, k) => sum + (v - points[j][k]) ** 2, 0) === 2
const faces: number[][] = []
for (let i = 0; i < 24; i++)
  for (let j = 0; j < i; j++) {
    if (!connected(i, j)) continue
    edges.push([i, j])
    for (let k = 0; k < j; k++) if (connected(i, k) && connected(k, j)) faces.push([i, j, k])
  }
export function project(t: number) {
  const a = 0.127 * t,
    b = 0.232 * t,
    c = t * 0.18
  return points.map(([x, y, z, w]) => {
    const u = x * Math.cos(a) + w * Math.sin(a)
    const v1 = w * Math.cos(a) - x * Math.sin(a)
    const h = y * Math.cos(b) + z * Math.sin(b)
    const v2 = z * Math.cos(b) - y * Math.sin(b)
    const d = v1 * Math.cos(c) - h * Math.sin(c)
    return v(u, h * Math.cos(c) + v1 * Math.sin(c), v2).multiplyScalar(15.7 / (2.36 - d))
  })
}

export function facets(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'facet'
  root.position.copy(pivot)
  scene.add(root)
  const m = new T.Matrix4()
  const rods = new T.InstancedMesh(
    new T.CylinderGeometry(0.012, 0.012, 1, 6),
    new T.MeshBasicMaterial({ color: 0xb9f9ff }),
    edges.length
  )
  const glass = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 p,coord;
   void main(){coord=normal;p=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p,coord;
   void main(){
     vec3 n=normalize(cross(dFdx(p),dFdy(p)));
     vec3 edge=coord/max(fwidth(coord),vec3(.00001));
     float sides=min(coord.x,min(coord.y,coord.z));
     float d=min(edge.x,min(edge.y,edge.z));
     float a=pow(1.-abs(dot(n,normalize(p))),3.);
     float line=pow(max(0.,cos(sides*150.)),22.)*.2*exp(-12.*sides);
     float k= .022+.079*a+.18*exp(-d*.31)+line+.05*exp(-sides*20.);
     gl_FragColor=vec4(mix(vec3(.095,.53,.93),vec3(.6,.33,1.),n.y*.5+.5),k);
   }`,
    })
  )
  const heads = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.17, 1),
    new T.MeshStandardMaterial({
      color: 0xdaad67,
      metalness: 0.41,
      roughness: 0.26,
      emissive: 0x4f2814,
    }),
    24
  )
  const geo = glass.geometry
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(faces.length * 9), 3))
  geo.setAttribute(
    'normal',
    new T.BufferAttribute(new Float32Array(faces.flatMap(() => [1, 0, 0, 0, 1, 0, 0, 0, 1])), 3)
  )
  root.add(glass, rods, heads)
  // Halfway points and inner struts make parallax visible during the crossing.
  const bars = new T.InstancedMesh(
    new T.BoxGeometry(0.053, 0.146, 0.053),
    new T.MeshBasicMaterial({ color: 0xffbe76 }),
    edges.length * 8
  )
  root.add(bars)
  const axis = v(0, 1),
    q = new T.Quaternion()
  const pos = geo.getAttribute('position')
  return {
    root,
    update(t: number) {
      const p = project(t)
      root.scale.setScalar(0.002 + 0.998 * smooth(2, 8, t))
      root.visible = t < 59
      p.forEach((x, i) => heads.setMatrixAt(i, m.makeTranslation(x)))
      faces.forEach(([a, b, c], i) => {
        for (const [j, k] of [a, b, c].entries()) pos.setXYZ(i * 3 + j, ...p[k].toArray())
      })
      pos.needsUpdate = true
      edges.forEach(([a, b], i) => {
        const d = p[b].clone().sub(p[a])
        const l = d.length()
        q.setFromUnitVectors(axis, d.normalize())
        const c = p[a].clone().lerp(p[b], 0.5)
        rods.setMatrixAt(i, m.compose(c, q, v(1, l, 1)))
        for (let j = 0; j < 8; j++) {
          c.lerpVectors(p[a], p[b], (i * 0.177 + j * 0.125 + t * 0.083) % 1)
          bars.setMatrixAt(i * 8 + j, m.compose(c, q, v(0.6, 1, 0.6)))
        }
      })
      for (const obj of [heads, rods, bars]) {
        obj.instanceMatrix.needsUpdate = true
        obj.boundingSphere = null
      }
      geo.boundingSphere = null
    },
  }
}
