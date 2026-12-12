import * as T from 'three'
import { env, type environmentUniforms } from './environment'

function profile() {
  // Circular nose and two C1 cubic spans. The last one has a shallow
  // inflection, so the highlight pinches into a needle instead of a cone.
  const path = new T.CurvePath<T.Vector2>()
  const v = (r: number, x: number) => new T.Vector2(r, x)
  path.add(new T.CubicBezierCurve(v(0, -2.35), v(0.552285, -2.35), v(1, -1.902285), v(1, -1.35)))
  path.add(new T.CubicBezierCurve(v(1, -1.35), v(1, -0.62), v(0.67, 0.12), v(0.42, 0.68)))
  path.add(new T.CubicBezierCurve(v(0.42, 0.68), v(0.22, 1.128), v(0.03, 1.85), v(0.0001, 2.35)))
  return new T.LatheGeometry(path.getPoints(66), 192).rotateZ(-Math.PI / 2)
}

export function createMirror(uniforms: ReturnType<typeof environmentUniforms>) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 normalV,world;
      void main(){
        normalV=mat3(modelMatrix)*normal;
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:
      env +
      `
    varying vec3 normalV,world;
    uniform samplerCube ships;
    void main(){
      vec3 n=normalize(normalV);
      vec3 eye=normalize(cameraPosition-world);
      vec3 r=reflect(-eye,n);
      float nv=max(0.,dot(n,eye));
      vec3 sky=dust(r);
      vec3 color=vec3(.009,.015,.025)+sky*.58;
      // Polar studio reflections in the same celestial reference frame
      // as the star field. Fine cloud structure breaks up the broad key.
      vec3 q=r;
      q.xy=turn(-.18)*q.xy;
      float band=q.y-.016*q.x+.044*q.z;
      vec2 uv=sphereUV(q);
      vec3 cirrus=texture2D(clouds,uv*vec2(1.9,2.1)+vec2(.42,.08)).rgb;
      float light=dot(cirrus,vec3(.25,.6,.15));
      float silver=smoothstep(.45,.8,band+.27*(light-.6));
      float focus=bell(q.x-.13,.74);
      color+=vec3(.65,.77,1.)*silver*(.1+.93*light*light)*(.19+focus);
      color+=vec3(.94,.96,1.)*silver*(.09+focus)*bell(band-.828,.13)*(.04+light);
      color+=vec3(.64,.77,1.)*.49*bell(band-.946,.028)*smoothstep(-.2,.1,q.z);
      color+=vec3(.72,.84,1.)*bell(band-.64+.13*(light-.55),.016)*.4;
      color=planet(color,r,probeCenter);
      vec3 reflected=textureCube(ships,r,-.46).rgb;
      color+=pow(reflected,vec3(.63))*1.35;
      vec3 sun=normalize(vec3(-.52,.19,-1.));
      color+=vec3(.93,.96,1.)*(1.8*bell(distance(r,sun),.112)+.3*bell(distance(r,sun),.39));
      float edge=pow(max(0.,1.-nv),5.);
      color+=vec3(.9,.96,1.)*bell(nv-.303,.046)*(.08+.81*bell(r.y-.42,.19)+.65*bell(r.y+.52,.13));
      float rim=.46+.48*abs(r.y)+.4*light;
      color+=vec3(.79,.87,1.)*(rim*edge+.12*pow(1.-nv,2.));
      color+=vec3(.8,.86,1.)*bell(nv-.24,.044)*(.24+.82*silver);
      gl_FragColor=vec4(color,1.);
    }`,
  })
  return new T.Mesh(profile(), material)
}
