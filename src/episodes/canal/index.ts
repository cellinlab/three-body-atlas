import * as T from 'three'
import { exhibit } from '../exhibit.ts'
import { randomSource, smooth } from '../../core/time.ts'
import { director, focus, point, position, stops, subject, global, track, V } from './course.ts'
import { valley } from './river.ts'
import { vessel } from './ship.ts'

function spray(scene: T.Scene) {
  const rng = randomSource(99)
  const count = 22000
  const g = new T.BufferGeometry()
  const seed = new T.Float32BufferAttribute(Array.from({ length: count * 3 }, rng), 3)
  g.setAttribute('position', seed)
  const uniforms = {
    yaw: { value: 0 },
    time: { value: 0 },
    height: { value: 720 },
    front: { value: V() },
  }
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time,height,yaw;
   uniform vec3 front;
   varying float alpha;
   void main(){
     float wave=smoothstep(48.,53.,time)*(1.-smoothstep(53.,62.,time));
     float alive=1.-smoothstep(53.,61.,time);
     float speed=(.13+position.z*position.z)*(5.+wave*12.);
     float span=max(.45,2.*speed/9.81);
     float u=fract(position.x+time/(.7+position.z*2.8));
     float side=sign(position.y-.5);
     float d=abs(position.y-.5)*2.;
     float r=fract(position.x*151.21),spread=fract(position.z*144.55);
     float space=4.+7.*sqrt(d)+u*(3.+7.*r+wave*spread*17.);
     float age=u*span;
     float alt=max(0.,age*(speed-4.905*age));
     vec3 v=vec3(side*space,alt,-u*(6.+d*7.)-d*14.+(r-.5)*(5.+wave*14.));
     v.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*v.xz;
     vec3 p=front+v;
     vec4 mv=viewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(height*(.28+wave*1.58)*position.z/max(1.,-mv.z),1.,32.);
     alpha=(.19+.16*wave)*(1.-u)*alive*(1.-.88*position.z*position.z);
   }`,
    fragmentShader: `varying float alpha;void main(){
     gl_FragColor=vec4(vec3(.91,.93,.89),alpha*(1.-smoothstep(.08,.5,distance(gl_PointCoord,vec2(.5)))));
     #include <colorspace_fragment>
   }`,
  })
  const mist = new T.Points(g, m)
  mist.frustumCulled = false
  scene.add(mist)
  return (t: number, h: number) => {
    mist.visible = t < 61
    uniforms.front.value.copy(global(0, V(0, 0.01, 103), t))
    uniforms.yaw.value = track(t).yaw
    uniforms.time.value = t
    uniforms.height.value = h
  }
}

export async function createExhibit() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.18, 4000)
  const land = valley(
    scene,
    await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'textures/dawn.webp')
  )
  const ship = vessel(),
    foam = spray(scene)
  scene.add(ship.group)
  const cast = new T.Raycaster()
  let time = 0
  return exhibit({
    id: 'canal',
    scene,
    camera,
    director,
    explore: {
      points: stops.map(({ id, name }) => ({ id, name })),
      entry: { id: 'ship', name: '跟船航行' },
      label: (id) => point(id)?.name ?? '自由飞行',
      tips: '点船体定位　·　滚轮缩放　·　空格跟船　·　C 返回电影',
      help: '沿船舷点选驾驶台、天线或烟囱。选择「错位」后播放，观察各层和水中倒影的变化。<br>本集为小说场景的独立视觉演绎。船身、河道和运动轨迹由程序构建，解体与水雾按时间编排。',
      position,
      focus,
      subject,
      readout(id, t) {
        const stop = point(id)
        if (!stop) return null
        return {
          title: stop.name,
          detail: t < 33 ? '航行中' : t < 51 ? '船体错位' : '搁浅',
          choices: [12, 39, 56].map((time, i) => ({
            name: ['航行', '错位', '靠岸'][i],
            time,
            active: Math.abs(time - t) < 0.3,
          })),
        }
      },
      pick(ndc) {
        cast.setFromCamera(ndc, camera)
        const hit = cast.intersectObject(ship.group, true)[0]
        if (!hit) return null
        const p = ship.group.worldToLocal(hit.point.clone())
        if (p.y < 5) return 'ship'
        const near = stops
          .slice(1)
          .map((s) => ({ id: s.id, d: position(s.id, time)!.distanceTo(hit.point) }))
          .sort((a, b) => a.d - b.d)[0]
        return near.d < 35 ? near.id : 'ship'
      },
      closest(p) {
        return p.eye[1] < 0.32 ? { ...p, eye: [p.eye[0], 0.32, p.eye[2]] } : p
      },
    },
    update(t, c, h, r) {
      time = t
      r.shadowMap.enabled = true
      r.shadowMap.type = T.PCFSoftShadowMap
      c.near = 0.078 + 0.56 * smooth(50, 300, c.position.y)
      c.updateProjectionMatrix()
      ship.update(t)
      land.update(t)
      foam(t, h)
    },
    dispose: land.dispose,
  })
}
