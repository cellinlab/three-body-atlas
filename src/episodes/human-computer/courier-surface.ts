import * as T from 'three'

// Stain, fibres and grazing sheen stay in the coordinate frame of the part,
// including on legs and reins. Suppress the highest frequency at distance.
const texture = `
  varying vec3 localPoint;
  float salt(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.101,.109,.113));
    q+=dot(q,q.yzx+30.91);
    return fract((q.x+q.y)*q.z);
  }
  float stain(vec2 uv){
    vec2 i=floor(uv), d=fract(uv);d=d*d*(3.-2.*d);
    return mix(mix(salt(i),salt(i+vec2(1.,0.)),d.x),mix(salt(i+vec2(0.,1.)),salt(i+1.),d.x),d.y);
  }
`

export function leathers() {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.64,
    metalness: 0.045,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localPoint=position;'
      )
    shader.fragmentShader =
      texture +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 uv=vec2(localPoint.z+.427*localPoint.x,localPoint.y-.586*localPoint.x);
        float widthPoint=length(fwidth(uv));
        float farFactor=1.-smoothstep(.008,.05,widthPoint);
        float closeFactor=1.-smoothstep(.0004,.006,widthPoint);
        float blotch=stain(uv*vec2(13.,16.))-.5;
        float hair=stain(vec2(uv.x*78.,uv.y*396.+9.*blotch))-.5;
        float fibre=stain(uv*263.)-.5;
        float weather=farFactor*.33*blotch+closeFactor*(hair*.67+fibre*.61);
        float coat=smoothstep(.03,.17,diffuseColor.r)*(1.-smoothstep(.079,.135,diffuseColor.g));
        diffuseColor.rgb*=.95+weather;
        float dust=smoothstep(.38,1.,1.-localPoint.y)*farFactor;
        diffuseColor.rgb+=vec3(.014,.009,.004)*dust*(.56+blotch);
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.65-.133*coat+.38*weather,.36,.81);
      `
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float graze=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=vec3(.069,.045,.021)*graze*(.481+coat)*max(.24,1.+weather);
        #include <opaque_fragment>
      `
        )
  }
  return mat
}
