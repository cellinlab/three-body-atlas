import * as T from 'three'

// Detail stays fixed in garment-local coordinates as an arm turns. Limit
// frequencies at distance to avoid sparkling fabric in moving shots.
const patina = `
varying vec3 tailored;
float grit(vec3 p){
  vec3 q=fract(p*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float mottling(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec3 x=vec3(1,0,0),y=vec3(0,1,0),z=vec3(0,0,1);
  float a=mix(mix(grit(i),grit(i+x),f.x),mix(grit(i+y),grit(i+x+y),f.x),f.y);
  float b=mix(mix(grit(i+z),grit(i+x+z),f.x),mix(grit(i+y+z),grit(i+x+y+z),f.x),f.y);
  return mix(a,b,f.z);
}
`

export function costume() {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.09 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 plate; varying vec2 tile; varying vec3 tailored;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n tailored=position; tile=plate;'
      )
    shader.fragmentShader =
      patina +
      'varying vec2 tile;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float size=length(fwidth(tailored));
        float wide=1.-smoothstep(.003,.016,size);
        float closeup=1.-smoothstep(.0007,.003,size);
        float stain=mottling(tailored*53.)-.5;
        float fiber=mottling(tailored*365.)-.5;
        float grain=grit(floor(tailored*800.))-.5;
        float weather=stain*.55*wide+fiber*.62*closeup+grain*.33*closeup;
        bool panel=tile.x>=0.;
        float pores=smoothstep(.12,.29,diffuseColor.r)*smoothstep(.023,.067,diffuseColor.g);
        diffuseColor.rgb*=1.+weather*(1.-pores*.77);
        if(panel){
          vec2 d=min(tile,1.-tile);
          float edge=min(d.x,d.y);
          float cut=1.-smoothstep(.005,.054,edge);
          float wear=clamp(.37+fiber*2.+stain*.76,0.,1.);
          diffuseColor.rgb+=vec3(.135,.103,.066)*cut*wear*wide;
          diffuseColor.rgb*=.66+.34*smoothstep(0.,.27,1.-tile.y);
          diffuseColor.rgb+=vec3(.016,.009,.005)*max(stain*2.,0.);
        }
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp((panel?.46:.76)+weather*.43,.34,.94);
      `
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        metalnessFactor=panel?.37:.035;
      `
        )
  }
  return material
}

export function linen() {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.96,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 weave; varying vec3 tailored;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n tailored=vec3(weave,0.);'
      )
    shader.fragmentShader =
      patina +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      float sc=length(fwidth(tailored));
      float cloth=1.-smoothstep(.002,.017,sc);
      float large=mottling(tailored*15.)-.5;
      float small=mottling(tailored*73.)-.5;
      float stripe=sin(tailored.x*643.)*sin(tailored.y*625.);
      diffuseColor.rgb*=.99+.26*large+cloth*(.19*small+.056*stripe);
    `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.11,.088,.065);
    `
        )
  }
  return material
}
