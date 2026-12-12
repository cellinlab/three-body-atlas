import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'

const markings = [
  { code: 'SV', colour: '#ac6828' },
  { code: 'OA', colour: '#116d83' },
  { code: 'TS', colour: '#be4624' },
]

// These four decals occupy the flat plates in vessel-outfit.ts. Their UVs
// run along the ship's length, so port and starboard read the same way up.
// A single atlas is repainted on selection, never per vessel or per frame.
export function createMarkings() {
  const group = new Group()
  if (typeof document === 'undefined')
    return { group, update: (_index: number, _variant: number) => {}, dispose: () => {} }

  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 160
  const ctx = canvas.getContext('2d')!
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const material = new MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const patch = new PlaneGeometry(0.079, 0.0165)
  for (const s of [-1, 1]) {
    const side = new Mesh(patch, material)
    side.position.set(s * 0.0701, 0.022, -0.259)
    side.rotation.y = (s * Math.PI) / 2
    const top = new Mesh(patch, material)
    top.position.set(s * 0.095, 0.0536, 0.188)
    top.rotation.set(-Math.PI / 2, 0, (s * Math.PI) / 2)
    group.add(side, top)
  }
  let previous = -1,
    lastClass = -1
  function update(index: number, variant: number) {
    if (previous === index && lastClass === variant) return
    previous = index
    lastClass = variant
    const { colour, code } = markings[variant] || markings[0]
    ctx.clearRect(0, 0, 768, 160)
    ctx.fillStyle = colour
    ctx.fillRect(0, 0, 172, 160)
    ctx.fillRect(183, 0, 13, 160)
    ctx.fillStyle = '#eee9d9'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 95px Helvetica, Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(code, 86, 88, 151)
    ctx.fillStyle = '#0e141c'
    ctx.font = 'bold 165px "Menlo",monospace'
    ctx.fillText(String(index + 1).padStart(4, '0'), 425, 89, 421)
    ctx.fillRect(659, 2, 5, 156)
    ctx.fillRect(678, 11, 90, 15)
    ctx.fillRect(678, 136, 90, 15)
    // Painted direction bars and a small machine-readable pattern.
    for (let i = 0; i < 12; i++) {
      if (index & (1 << i)) ctx.fillRect(680 + (i % 6) * 15, 40 + Math.floor(i / 6) * 45, 10, 36)
    }
    map.needsUpdate = true
  }
  return {
    group,
    update,
    dispose() {
      group.clear()
      map.dispose()
      patch.dispose()
      material.dispose()
    },
  }
}
