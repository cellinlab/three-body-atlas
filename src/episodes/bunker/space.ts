import * as T from 'three'
import { env } from '../droplet/environment'
import { jupiter, radius, moonRadius, europa } from './camera'
export function space(scene: T.Scene, galaxy: T.Texture, clouds: T.Texture, ice: T.Texture) {
  galaxy.wrapS = T.RepeatWrapping
  galaxy.wrapT = T.MirroredRepeatWrapping
  clouds.wrapS = T.RepeatWrapping
  clouds.wrapT = T.MirroredRepeatWrapping
  ice.wrapS = T.RepeatWrapping
  const uniforms = {
    galaxy: { value: galaxy },
    clouds: { value: clouds },
    radius: { value: radius },
    jupiter: { value: jupiter },
    seconds: { value: 0 },
  }
  const sky = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;void main(){ray=position;
     gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader:
        env +
        `varying vec3 ray;
   void main(){
      vec3 d=normalize(ray);
      vec3 k=d;k.xy=turn(-.6)*k.xy;
      vec3 bg=dust(k)*vec3(.34,.51,.74)+stars(d);
      vec3 a=jupiter-cameraPosition;
      float h=sqrt(max(0.,1.-sq(radius/length(a))));
      float u=dot(d,normalize(a));
      float e=u-h;
      vec3 glow=vec3(1.,.572,.266);
      vec3 c=bg+glow*(.24*exp(-abs(e)*42.)+.6*exp(-abs(e)*239.));
      if(e>0.){
        float depth=sqrt(max(0.,u*u-h*h));
        vec3 dir=normalize(d*(u-depth)-normalize(a));
        dir.xy=turn(.21)*dir.xy;
        vec2 q=sphereUV(dir)+vec2(.27+seconds*.0007,0.);
        vec3 map=texture2D(clouds,q).rgb;
        vec3 noise=texture2D(clouds,vec2(4.,3.)*q).rgb;
        map*=noise*.64+.6;
        float warm=.13+.24*max(0.,-dir.x+.35*dir.y)+.22*pow(1.-depth,5.);
        c=map*warm*vec3(1.48,.98,.73)+vec3(.04,.034,.045);
        c+=glow*(.42*exp(-depth*14.)+.48*exp(-depth*46.));
      }
      gl_FragColor=vec4(c,1.);
   }`,
    })
  )
  sky.renderOrder = -100
  sky.frustumCulled = false
  scene.add(sky)
  const moon = new T.Mesh(
    new T.SphereGeometry(moonRadius, 216, 128),
    new T.ShaderMaterial({
      uniforms: { ice: { value: ice } },
      vertexShader: `varying vec3 n,l; varying vec2 tex;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       n=mat3(modelMatrix)*normal;
       l=cameraPosition-p.xyz;tex=uv;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
      fragmentShader: `varying vec3 n,l;varying vec2 tex;uniform sampler2D ice;
    void main(){
       vec3 norm=normalize(n);
       float edge=pow(1.-max(0.,dot(norm,normalize(l))),4.);
       float d=dot(norm,normalize(vec3(-.59,-.66,.44)));
       vec3 map=texture2D(ice,tex).rgb;
       vec3 detail=texture2D(ice,tex*vec2(3.,2.)+vec2(.4,.12)).rgb;
       map=clamp((map-.52)*1.28+.41,.03,1.)*(.62+detail*.51);
       float sunlight=.16+.77*smoothstep(-.16,1.,d);
       vec3 c=map*vec3(.87,1.,1.12)*sunlight+vec3(.01,.021,.049);
       c+=edge*vec3(.32,.5,.68);
       gl_FragColor=vec4(c,1.);
    }`,
    })
  )
  moon.name = 'europa'
  scene.add(moon)
  return {
    moon,
    update(t: number) {
      moon.position.copy(europa(t))
      moon.rotation.set(0.36, -3.32 + t * 0.014, 0.33)
      uniforms.seconds.value = t
    },
  }
}
