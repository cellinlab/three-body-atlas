import * as T from 'three'
import { env } from '../droplet/environment'
import { randomSource, smooth } from '../../core/time'
import { tilt } from './camera'

export function stars(scene: T.Scene, galaxy: T.Texture) {
  galaxy.wrapS = T.RepeatWrapping
  galaxy.wrapT = T.MirroredRepeatWrapping
  const uniforms = {
    galaxy: { value: galaxy },
    exposure: { value: 0 },
    portrait: { value: 0 },
    cut: { value: 0 },
  }
  const backdrop = new T.Mesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;void main(){ray=position;
   gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader:
        env +
        `varying vec3 ray;uniform float cut,exposure;
   void main(){
     vec3 d=normalize(ray);
     vec3 k=d;
     k.xy=turn(-.27)*k.xy;
     vec3 st=stars(k);
     vec3 neb=dust(k)*vec3(.87,.69,1.3)*.89;
     vec3 col=(st+neb+starlight(k))*(1.-cut*.78);
     col+=vec3(.018,.017,.042);
     col+=vec3(1.,.67,.54)*exposure*exp(-1.8*length(d+normalize(cameraPosition)));
     gl_FragColor=vec4(col,1.);
   }`,
    })
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -99
  scene.add(backdrop)
  return (t: number) => {
    uniforms.exposure.value = 1.2 * Math.exp(-Math.abs(t - 64.12) * 2)
    uniforms.cut.value = smooth(61, 65, t)
  }
}

export function falling(scene: T.Scene) {
  const r = randomSource(2449)
  const pos = new Float32Array(94800 * 3)
  for (let i = 0; i < pos.length; i++) pos[i] = r()
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  const uniforms = { age: { value: 0 }, h: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `uniform float age,h;
    varying vec3 col;
    void main(){
      float a=position.x*6.2831853;
      float s=age-63.;
      float k=smoothstep(-2.,1.15,s);
      float g=max(0.,s-1.);
      float f=position.y*6.2831853;
      float radius=35.+10.1*sin(f);
      float size=3.+position.z*19.;
      vec3 p=vec3((1.+.62*k)*radius*cos(a),radius*sin(a)*(1.-k),10.1*cos(f)*(1.-k));
      float drift=cos(f)*sin(a*27.)+sin(32.*f+41.*a);
      p.x=mix(p.x,(1.+g*.067)*84.*(position.x*2.-1.),smoothstep(1.,2.6,s));
      p.y+=k*(.7+g*.73)*drift*(.15+position.z*.85);
      p.z+=k*size*sin(f+position.z*3.)*sqrt(g);
      p.y+=k*sin(f)*.021*p.x;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp((.08+pow(position.z,8.)*.9)*h/gl_Position.w,1.,19.);
      float flicker=.88+.12*sin(4.*age+341.*position.x);
      col=mix(vec3(.6,.35,.9),vec3(1.,.43,.17),k)*(.36+.64*position.z)*flicker;
      col*=smoothstep(-1.3,.6,s)*(.88+1.4*exp(-abs(s-1.12)*3.));
    }`,
    fragmentShader: `varying vec3 col;
    void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(col,exp(-d*d*18.)*.86);}`,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  })
  const cloud = new T.Points(geo, material)
  cloud.rotation.set(0, tilt, 0.155, 'YXZ')
  cloud.frustumCulled = false
  scene.add(cloud)
  const plane = new T.Mesh(
    new T.PlaneGeometry(420, 246),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms,
      vertexShader: `varying vec2 q;void main(){q=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float age;
    void main(){
      float p=exp(-abs(age-64.12)*2.2);
      float d=abs(q.y);
      float a=exp(-3.5*abs(q.x));
      float y=length(vec2(q.x,q.y*.56));
      float h=1.-smoothstep(.73,1.,abs(q.x));
      float f=p*(exp(-d*40.)*2.+1.5*exp(-d*5.)+exp(-y*4.)*3.1);
      f+=.27*exp(-d*15.);
      gl_FragColor=vec4(vec3(1.,.51,.24),h*f*a*smoothstep(62.,64.,age));
    }`,
    })
  )
  plane.rotation.copy(cloud.rotation)
  scene.add(plane)
  const lines = new T.BufferGeometry()
  const ps = new Float32Array(1800 * 6),
    colors = new Float32Array(ps.length)
  for (let i = 0; i < ps.length; i += 6) {
    const x = (r() - 0.5) * 280,
      y = (r() - 0.5) * 189,
      z = (r() - 0.7) * 140
    const w = 1 + r() ** 4 * 85,
      c = r() ** 3 * 0.62
    ps.set([x, y, z, x + w, y + 0.16 * w, z], i)
    colors.set([0.11 * c, 0.11 * c, 0.22 * c, c, c * 0.68, c * 0.57], i)
  }
  lines.setAttribute('position', new T.BufferAttribute(ps, 3))
  lines.setAttribute('color', new T.BufferAttribute(colors, 3))
  const streaks = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  )
  scene.add(streaks)
  return (t: number, h: number) => {
    plane.rotation.z = cloud.rotation.z = t * 0.015 - 0.77
    cloud.visible = plane.visible = t >= 61
    uniforms.age.value = t
    uniforms.h.value = h
    streaks.visible = t >= 53 && t <= 65
    streaks.material.opacity = smooth(53, 60, t) * (1 - smooth(63, 65, t))
    streaks.position.x = (t - 61) * 6
  }
}
