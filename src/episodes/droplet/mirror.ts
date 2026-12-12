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
      varying vec3 normalV,world,local;
      void main(){
        normalV=mat3(modelMatrix)*normal;
        local=position;
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:
      env +
      `
    varying vec3 normalV,world,local;
    // A distant rectangular light array sampled analytically. The two axes
    // stretch with the mirror, and footprints widen at grazing angles.
    vec3 formation(vec3 r){
      vec3 q=r;
      q.xy=turn(-.115)*q.xy;
      float e=q.y+.028+.042*q.x;
      float dy=e/(.73-e);
      float dx=(atan(q.x,q.z)+local.x*.34)*7.5/(1.04-e);
      vec2 g=vec2(dx,dy*10.);
      vec2 fw=clamp(fwidth(g),.003,.48);
      vec2 tile=floor(g+.5);
      vec2 f=g-tile;
      float brightness=.45+.54*hash(tile);
      float gate=(1.-smoothstep(.24,.36,e))*smoothstep(-.33,-.23,e)*smoothstep(-.52,.04,q.z);
      vec2 size=max(vec2(.026,.043),fw*.65);
      vec2 uv=f/size;
      float dotLight=1.3*exp(-dot(uv,uv))+.42*exp(-.088*dot(uv,uv));
      float flare=bell(uv.y,.36)*bell(uv.x,6.)*.45;
      float lines=.036*bell(uv.y,1.3)+.009*bell(uv.x,1.2);
      vec3 color=vec3(.45,.71,1.)*(dotLight+flare+lines)+vec3(.83,.89,1.)*bell(length(uv),.76);
      float afterglow=(1.-smoothstep(59.,64.,seconds))*step(60.,seconds);
      color=mix(color,vec3(1.,.44,.16)*(dotLight+flare),afterglow);
      float remain=fleetPresence+afterglow*pow(hash(tile+.2),6.);
      return color*gate*brightness*clamp(1.-e*2.,.22,1.2)*remain;
    }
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
      // The ochre limb of Jupiter below the observer.
      vec3 p=r;
      p.xy=turn(-.32)*p.xy;
      float h=-p.y+.045*p.x;
      vec2 juv=vec2(.6+atan(p.x,p.z)*.24,.378+(h-.83)*.77-.035*p.x);
      vec3 j=texture2D(clouds,juv+vec2(seconds*.00036,0.)).rgb;
      float lower=smoothstep(.52,.75,h);
      color+=lower*pow(j,vec3(1.6))*(.28+.57*bell(h-.93,.15))*(.8+.2*p.z);
      color+=vec3(.98,.86,.74)*bell(h-.902,.033)*.18;
      color+=formation(r);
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
