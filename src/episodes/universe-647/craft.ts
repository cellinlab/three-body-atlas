import * as T from 'three'
import type { Pose } from '../../core/free'
import type { Inspection } from '../../core/types'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const solid = (color: number, metalness = 0, roughness = 0.78) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
export const lit = (color: number) => new T.MeshBasicMaterial({ color })
export function place<A extends T.Object3D>(group: T.Object3D, obj: A, p = v()) {
  group.add(obj)
  obj.position.copy(p)
  return obj
}
export function mesh(group: T.Object3D, geo: T.BufferGeometry, mat: T.Material, p = v()) {
  const m = place(group, new T.Mesh(geo, mat), p)
  m.castShadow = m.receiveShadow = !mat.transparent
  return m
}
export function box(group: T.Object3D, mat: T.Material, p: T.Vector3, w: number, h: number, d: number) {
  return mesh(group, new T.BoxGeometry(w, h, d), mat, p)
}
export function ball(group: T.Object3D, mat: T.Material, p: T.Vector3, r: number, n = 24) {
  return mesh(group, new T.SphereGeometry(r, n, n * 0.7), mat, p)
}
export function rod(group: T.Object3D, mat: T.Material, a: T.Vector3, b: T.Vector3, r: number, r2 = r) {
  const m = mesh(group, new T.CylinderGeometry(r2, r, a.distanceTo(b), 9), mat, a.clone().lerp(b, 0.5))
  m.quaternion.setFromUnitVectors(v(0, 1), b.clone().sub(a).normalize())
  return m
}
export function batch(group: T.Object3D, geo: T.BufferGeometry, mat: T.Material, n: number) {
  const m = place(group, new T.InstancedMesh(geo, mat, n))
  m.castShadow = m.receiveShadow = true
  const d = new T.Object3D()
  m.count = 0
  function put(p: T.Vector3, s: T.Vector3, c?: T.Color, angle = v()) {
    d.position.copy(p)
    d.scale.copy(s)
    d.rotation.set(angle.x, angle.y, angle.z)
    d.updateMatrix()
    if (c) m.setColorAt(m.count, c)
    m.setMatrixAt(m.count++, d.matrix)
  }
  return { m, put }
}
export function flare(group: T.Object3D, p: T.Vector3, size: number, tint: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let k = 0; k <= 32; k++) {
    const q = k / 32
    g.addColorStop(q, 'rgba(255,255,255,' + Math.pow(1 - q, 3) / (1 + q * 8) + ')')
  }
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(canvas)
  const m = place(
    group,
    new T.Sprite(
      new T.SpriteMaterial({
        map: tex,
        color: tint,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    ),
    p
  )
  m.scale.setScalar(size)
  m.renderOrder = 10
  return m
}
export function lens(aspect: number, eye: T.Vector3, target: T.Vector3, fov: number, fit = 1): Pose {
  return {
    eye: eye.toArray(),
    target: target.toArray(),
    fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, fit / aspect)),
  }
}
export const skyVertex = `
varying vec3 dir;
void main(){
 dir=position;
 gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*dir,1.)).xyww;
}`
export const noise = `
float hash(vec2 p){
 vec3 a=fract(p.xyx*.1031);
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float n2(vec2 p){
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fbm(vec2 p){
 float a=.52,f=0.;
 for(int i=0;i<5;i++){f+=a*n2(p);p=mat2(1.52,1.26,-1.26,1.52)*p+26.23;a*=.51;}
 return f;
}`
export function sky(s: T.Scene, shader: string, uniforms: Record<string, T.IUniform>) {
  const m = mesh(
    s,
    new T.SphereGeometry(2, 32, 20),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: skyVertex,
      fragmentShader: shader,
      side: T.BackSide,
      depthWrite: false,
    })
  )
  m.frustumCulled = false
  m.renderOrder = -100
  m.castShadow = false
  return m
}

export type Site = {
  name: string
  where: (t: number) => T.Vector3
  eye: T.Vector3
  angle: number
  detail: string
  time: number
  span: [number, number]
}
export function visit(
  camera: T.PerspectiveCamera,
  sites: Record<string, Site>,
  entry: { name: string; id: string },
  subject: (t: number) => string,
  help: string
) {
  const ray = new T.Raycaster()
  const targets: T.Object3D[] = []
  const watch = (o: T.Object3D, id: string) => {
    o.userData.visit = id
    targets.push(o)
  }
  const explore: Omit<Inspection, 'cameraPose'> = {
    entry,
    points: Object.entries(sites).map(([id, { name }]) => ({ id, name })),
    subject,
    help,
    tips: '点选地标　·　滚轮缩放　·　右键平移　·　空格跟随　·　C 回到电影',
    position: (id, t) => sites[id]?.where(t) ?? null,
    label: (id) => sites[id]?.name ?? '自由飞行',
    focus(id, t, a) {
      const s = sites[id] ?? sites[entry.id],
        p = s.where(t)
      return lens(a, s.eye.clone().add(p), p, s.angle, 0.98)
    },
    closest: (p) => p,
    recall(id, t) {
      const s = sites[id]
      return s && (t < s.span[0] || t >= s.span[1]) ? s.time : t
    },
    readout(id, t) {
      const s = sites[id]
      if (!s) return null
      const [a, b] = s.span
      const focus = [a, s.time, b - 0.25]
      return {
        title: s.name,
        detail: s.detail,
        choices: ['起始', '近观', '尾声'].map((name, i) => ({
          name,
          time: focus[i],
          target: id,
          active: Math.abs(t - focus[i]) < 0.2,
        })),
      }
    },
    pick(pt) {
      ray.setFromCamera(pt, camera)
      for (const hit of ray.intersectObjects(targets, true)) {
        let obj: T.Object3D | null = hit.object,
          key = ''
        while (obj && obj.visible) {
          if (!key && obj.userData.visit) key = obj.userData.visit
          obj = obj.parent
        }
        if (key && !obj) return key
      }
      return null
    },
  }
  return { watch, explore }
}
