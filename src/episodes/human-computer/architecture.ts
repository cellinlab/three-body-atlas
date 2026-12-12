import * as T from 'three'
import { Works, patina } from './architecture-mesh.ts'
import { highTerrace, palace } from './architecture-palace.ts'
import { createDrummer } from './drummer.ts'
import { drum, sphere } from './architecture-instruments.ts'
import { standards } from './architecture-banners.ts'

function waystation() {
  const b = new Works()
  b.box(0, 0.236, 0, 4.25, 0.473, 4.6, 0x4c463e, 1, 0.17)
  b.box(0, 1.723, 0, 3.931, 2.558, 4.253, 0xa87751, 1, 0.572)
  b.box(0, 3.067, 0, 3.281, 0.268, 3.737, 0x3d2c27)
  b.box(0, 3.244, 0, 3.43, 0.132, 3.914, 0x975236)
  for (const s of [-1, 1]) {
    b.box(s * 1.261, 4.539, 0, 0.173, 2.48, 0.182, 0x903d25)
    b.rod([0, 4.448, 0], [0, 4.448, s * 0.455], 0.93, 0x8e3724, 16, 0.814)
    b.rod([0, 4.448, s * 0.452], [0, 4.448, s * 0.534], 0.83, 0xd0b589, 16, 0.79)
    b.rod([0, 4.448, s * 0.522], [0, 4.448, s * 0.559], 0.361, 0x66322a, 12)
    for (const f of [-1, 1]) b.rod([s * 1.26, 3.309, f * 0.86], [s * 1.26, 4.275, 0], 0.11, 0x703120, 4)
  }
  b.box(0, 4.448, 0, 2.514, 0.114, 0.152, 0x26272b)
  b.box(0, 5.553, 0, 3.306, 0.189, 0.224, 0x4b2b21)
  return b.geometry()
}

export function createArchitecture() {
  const group = new T.Group()
  group.name = '观象台'
  const map = patina()
  const wood = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    bumpMap: map,
    bumpScale: 0.009,
    roughness: 0.83,
  })
  // Exterior cavities, runs of mineral stain below the parapets and a
  // directional timber grain. Local coordinates stay fixed as the sun moves.
  wood.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 station;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n station=position;'
      )
    shader.fragmentShader =
      'varying vec3 station;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 hor=vec2(station.x+station.z,station.y);
      float staining=texture2D(map,hor*vec2(.228,.042)).r;
      float crust=texture2D(map,hor*vec2(.037,.082)).r;
      vec3 finish=vec3(.375)+staining*.48+crust*.24;
      float weather=fract(hor.y/3.25);
      if(station.y<12.92){
        finish*=mix(vec3(.415,.33,.275),vec3(1.16),
          smoothstep(.037,.314,weather+.3*(staining-.64))*(1.-.47*smoothstep(.685,.925,weather-.19*(staining-.72))));
      } else {
        float wear=texture2D(map,station.xz*vec2(.114,.149)).r;
        finish*=.53+wear*.608;
        if(abs(station.y-13.)<.052){
          float distanceToWall=abs(station.x)-9.14;
          vec2 instrument=abs(vec2(abs(station.x)-4.35,station.z+5.1));
          float shade=min(max(instrument.x-1.89,instrument.y-1.22),max(distanceToWall,.63-station.z));
          finish*=mix(.49,1.22,smoothstep(-.11,.87,shade));
        }
      }
      diffuseColor.rgb*=finish;
    `
      )
  }
  const bronze = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.51,
  })
  const structures: T.Mesh[] = []
  const assemble = (b: Works, material: T.Material = wood) => {
    const building = new T.Mesh(b.geometry(), material)
    building.castShadow = building.receiveShadow = true
    structures.push(building)
    group.add(building)
  }

  const base = new Works(),
    hall = new Works(),
    instruments = new Works(),
    trim = new Works(),
    poles = new Works()
  highTerrace(base)
  palace(hall)
  drum(instruments, trim)
  sphere(instruments, trim)
  const flags = standards(poles, trim)
  assemble(base)
  assemble(hall)
  assemble(instruments)
  assemble(trim, bronze)
  assemble(poles)
  const player = createDrummer()
  group.add(flags.banners, player.group)
  const outer = new T.InstancedMesh(waystation(), wood, 14)
  let n = 0
  for (const side of [-1, 1])
    for (let i = -3; i <= 3; i++)
      outer.setMatrixAt(n++, new T.Matrix4().makeTranslation(side * 39.5, 0, 165 * i + 6.5))
  outer.castShadow = outer.receiveShadow = true
  group.add(outer)
  return {
    group,
    update(t: number) {
      flags.update(t)
      player.update(t)
    },
    dispose() {
      for (const mesh of structures) mesh.geometry.dispose()
      player.dispose()
      flags.dispose()
      outer.geometry.dispose()
      outer.dispose()
      wood.dispose()
      bronze.dispose()
      map.dispose()
      group.clear()
    },
  }
}
