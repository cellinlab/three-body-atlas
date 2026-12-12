// World-space field markings. Group boundaries follow the aisles of the
// real array. One side has 50 blocks, 25 adders each. Match line widths
// to the pixel footprint to keep the finer paths legible during the dive.
export const roads = /* glsl */ `
float avenue(float coord,float period,float width,float aa){
  return rect(mod(coord+period*.5,period)-period*.5,width,aa);
}
vec3 plains(vec3 base, vec2 p, sampler2D terrain, float flag, float pulse, float ground){
  if(cameraPosition.y<=180.) return base;
  float m=max(.07,length(fwidth(p))*.47);
  vec2 q=abs(p);
  float edge=max(q.x,q.y)-3000.;
  float side=min(q.x,q.y);
  vec2 cell=vec2((q.x-48.)/59.04,q.y/60.);
  float soil=texture2D(terrain,p*.000138+vec2(.45,.56)).r;
  float ridge=texture2D(terrain,mat2(.71,.62,-.62,.71)*p*.000041+.73).g;
  float cloud=texture2D(terrain,p*.000243+.61).g;
  float grain=clamp(.28+ground*.41+soil*1.1+ridge*.99+cloud*.78,.52,1.55);
  // Broken morning light grazes the road edges. Use broad noise sampled
  // in field coordinates so the patches stay put as the camera closes in.
  float sun=clamp(.47-.00011*dot(p,vec2(.75,.42))+.93*(ridge-cloud),.0,1.);
  float light=.54+.8*sun;

  vec3 gold=vec3(.92,.53,.19)*grain*light;
  vec3 clay=vec3(.28,.128,.053)*grain;
  vec3 ink=vec3(.014,.016,.021)*grain;
  vec3 floorColour=vec3(.024,.020,.018)*pow(grain,4.7)*light;
  // Wheel tracks leaving the perimeter, laid out like fan-out traces.
  float bank=floor((side+300.)/600.);
  float outward=max(0.,edge-193.);
  float fan=side-min(outward,270.+90.*bank)*.42;
  float wheel=avenue(fan,60.,5.6,m);
  float lines=avenue(fan,600.,202.,12.+m)*wheel;
  float post=avenue(fan,60.,12.,m)*avenue(outward,750.,13.,m);
  float reach=(1.-smoothstep(640.,3140.,outward))*smoothstep(185.,200.,edge);
  floorColour+=(gold*.20*lines+gold*.17*post)*reach;
  // Parallel roads at the outer muster ground and rows of staging pads.
  float rim=rect(edge-80.,99.,m);
  vec3 border=ink+clay*(.11+.12*avenue(side,120.,48.,m));
  border+=gold*(rect(edge-8.,8.,m)+rect(edge-34.,3.,m)+rect(edge-153.,4.,m));
  float pads=rect(edge-94.,31.,m)*avenue(side,120.,35.,m);
  border=mix(border,clay*1.76,pads);
  border+=gold*.42*rect(edge-71.,5.,m)*avenue(side,120.,34.,m);
  border+=gold*.48*rect(edge-52.,19.,m)*avenue(side,120.,6.,m);
  floorColour=mix(floorColour,border,rim);
  // Different groupings of five and ten blocks make the scale visible.
  vec2 sector=floor(cell/5.);
  vec2 lineDist=abs(fract(cell)-.5);
  float core=step(2.,sector.x)*step(sector.x,7.)*step(2.,sector.y)*step(sector.y,7.);
  float bus=max(step(sector.x,1.),step(sector.y,1.));
  float band=core*(1.-step(4.,sector.x)*step(sector.x,5.)*step(4.,sector.y)*step(sector.y,5.));
  float horizontal=mod(floor(sector.y*.5)+floor(sector.x*.5),2.);
  float seam=mix(lineDist.x,lineDist.y,horizontal);
  float dr=.43+step(1.,mod(sector.x+sector.y,3.))*.25;
  float well=step(1.,mod(sector.x,3.))*step(1.,mod(sector.y,3.));
  vec3 ranks=mix(vec3(.022,.024,.028),vec3(.087,.050,.030),bus);
  ranks=mix(ranks,vec3(.005,.016,.023),band);
  ranks*=.64+.56*well;
  ranks*=.23+1.94*(1.-flag);
  ranks+=vec3(.036,.022,.007)*pulse;
  ranks*=grain*light;
  vec2 aa=vec2(m/59.04,m/60.);
  vec2 small=vec2(avenue(cell.x,1.,.039,aa.x),avenue(cell.y,1.,.039,aa.y));
  float streets=max(small.x,small.y);
  float sideLane=1.-rect(seam,.453,aa.x);
  vec3 circuit=ranks+clay*dr*(.22*streets+.66*sideLane)*(.62+bus);
  // Narrow rungs within each bank, like the access lanes between ranks.
  float rung=avenue(mix(cell.x,cell.y,horizontal),.5,.058,aa.x);
  circuit+=vec3(.023,.038,.041)*rung*band*(1.-well);
  float pair=mix(avenue(cell.y,5.,.22,aa.y),avenue(cell.x,5.,.22,aa.x),horizontal);
  circuit=mix(circuit,ink*.65,pair);
  float ix=avenue(cell.x,5.,.054,aa.x);
  float iz=avenue(cell.y,5.,.054,aa.y);
  float split=mix(ix,iz,horizontal);
  float route=max(avenue(cell.x,10.,.128,aa.x),avenue(cell.y,10.,.128,aa.y));
  float darkGap=max(avenue(cell.x,10.,.296,aa.x),avenue(cell.y,10.,.296,aa.y));
  circuit=mix(circuit,ink,darkGap*.68);
  circuit+=gold*(.63*split+.12*max(ix,iz)+route*.69);
  float exchange=avenue(cell.x,10.,.33,aa.x)*avenue(cell.y,10.,.33,aa.y);
  circuit=mix(circuit,gold*1.33,exchange);
  // A darker axial road for the couriers, lined with way stations.
  float spine=rect(q.x,47.,m);
  vec3 centre=ink+gold*(.72*rect(q.x-29.,6.,m)+.42*rect(q.x,4.,m));
  centre+=gold*rect(q.y,33.,m)*rect(q.x,28.,m);
  circuit=mix(circuit,centre,spine);
  vec3 complete=mix(floorColour,circuit,1.-smoothstep(-10.-m,-10.+m,edge));
  float brush=smoothstep(180.,1690.,cameraPosition.y);
  return mix(base,complete,brush);
}
`
