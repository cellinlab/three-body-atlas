import { Surface, type V, ink, red, saffron, bronze, trim, leather } from './courier-mesh.ts'
import { portrait, skin } from './operator-head.ts'

export function lowerRider() {
  const p = new Surface()
  for (const s of [-1, 1]) {
    p.loft(
      0x493d36,
      [
        [1.206, 0.029, 0.048, -0.244, s * 0.377],
        [1.264, 0.081, 0.102, -0.25, s * 0.39],
        [1.33, 0.089, 0.114, -0.221, s * 0.377],
        [1.45, 0.103, 0.141, -0.124, s * 0.292],
        [1.521, 0.133, 0.156, -0.066, s * 0.218],
        [1.59, 0.116, 0.137, -0.022, s * 0.129],
        [1.653, 0.073, 0.078, 0.004, s * 0.112],
      ],
      12,
      true
    )
    p.blob(0x51443c, [s * 0.391, 1.269, -0.238], [0.077, 0.094, 0.099])
    p.rod(0x382818, [s * 0.389, 1.284, -0.236], [s * 0.41, 0.887, -0.083], 0.067, 0.049, 10)
    for (let i = 0; i < 5; i++) {
      const y = 0.98 + 0.047 * i,
        z = -0.122 - 0.018 * i
      p.rod(
        i % 2 === 0 ? ink : leather,
        [s * 0.408, y, z],
        [s * 0.405, y + 0.02, z - 0.009],
        0.058 + 0.002 * i,
        0.059 + 0.002 * i,
        10
      )
    }
    p.blob(0x2b2421, [s * 0.412, 0.878, -0.136], [0.063, 0.058, 0.128], -0.012)
    p.blob(ink, [s * 0.412, 0.844, -0.13], [0.064, 0.023, 0.141], -0.09)
    // Layered riding coat over the saddle.
    for (let k = 0; k < 5; k++) {
      const z = -0.101 + 0.072 * k
      p.panel(
        k % 2 === 0 ? 0x591b13 : red,
        [s * 0.387, 1.34, z],
        [s * 0.381, 1.363, z + 0.08],
        [s * 0.135, 1.648, z * 0.7],
        [s * 0.137, 1.643, (z - 0.08) * 0.7]
      )
      p.rod(leather, [s * 0.387, 1.34, z], [s * 0.381, 1.363, z + 0.08], 0.009)
    }
  }
  p.blob(ink, [0, 1.598, 0.011], [0.184, 0.124, 0.158])
  return p.geometry()
}

export function upperRider() {
  const p = new Surface()
  const chest = (y: number) => -0.562 * (y - 1.606)
  const w = (y: number) => 0.185 + 0.029 * Math.sin((y - 1.68) * 6.05)
  p.loft(
    ink,
    [
      [1.574, 0.175, 0.127, 0.03],
      [1.699, 0.183, 0.135, -0.057],
      [1.77, 0.179, 0.13, -0.098],
      [1.97, 0.204, 0.129, -0.202],
      [2.05, 0.176, 0.114, -0.245],
      [2.106, 0.081, 0.081, -0.307],
    ],
    16,
    true
  )
  p.loft(
    leather,
    [
      [1.635, 0.192, 0.146, -0.024],
      [1.702, 0.196, 0.149, -0.058],
    ],
    16,
    true
  )
  // Small overlapping lacquered plates follow the rider's lean.
  for (let i = 0; i < 7; i++) {
    const y = 1.69 + 0.049 * i
    for (let j = 0; j < 18; j++) {
      function point(k: number, u: number): V {
        const theta = ((j + k) * Math.PI) / 9
        return [(w(y + u) + 0.004) * Math.sin(theta), y + u, chest(y + u) - 0.149 * Math.cos(theta)]
      }
      p.panel(
        [0x393a3a, 0x332f2c, 0x413a34][(j + i * 2) % 3],
        point(0, 0),
        point(0.94, 0),
        point(0.94, 0.046),
        point(0, 0.046)
      )
      if (j % 2 === 0) p.rod(bronze, point(0.37, 0.033), point(0.6, 0.033), 0.0024, 0.0024, 4)
    }
  }
  for (const s of [-1, 1]) {
    p.cord(
      red,
      [
        [s * 0.171, 1.993, -0.215],
        [s * 0.249, 1.899, -0.169],
        [s * 0.245, 1.755, -0.158],
      ],
      0.086,
      0.072,
      10
    )
    p.cord(
      0x93311c,
      [
        [s * 0.241, 1.775, -0.161],
        [s * 0.224, 1.742, -0.244],
        [s * 0.152, 1.715, -0.371],
      ],
      0.071,
      0.054,
      10
    )
    p.blob(red, [s * 0.247, 1.783, -0.15], [0.067, 0.09, 0.076], 0, 8, 5)
    p.rod(leather, [s * 0.184, 1.727, -0.303], [s * 0.131, 1.706, -0.388], 0.061, 0.046, 9)
    p.blob(skin[2], [s * 0.11, 1.702, -0.402], [0.043, 0.046, 0.056], -0.161)
    p.blob(0x442c20, [s * 0.117, 1.698, -0.402], [0.048, 0.045, 0.044])
    for (let k = 0; k < 3; k++) {
      const x = s * (0.177 + 0.023 * k),
        y = 2.01 - 0.043 * k,
        z = -0.214 + 0.014 * k
      p.loft(
        k % 2 === 0 ? 0x383533 : 0x322e2a,
        [
          [y - 0.027, 0.099, 0.126, z, x],
          [y - 0.016, 0.098, 0.125, z, x],
          [y + 0.018, 0.092, 0.119, z, x],
          [y + 0.026, 0.082, 0.11, z, x],
        ],
        10,
        true
      )
      p.loft(
        0xaf8254,
        [
          [y - 0.031, 0.1, 0.127, z, x],
          [y - 0.026, 0.1, 0.127, z, x],
        ],
        10,
        true
      )
      if (k === 0) p.blob(0x4a3d2e, [x, y + 0.022, z], [0.083, 0.025, 0.113])
      for (let j = -1; j <= 1; j++)
        p.blob(
          bronze,
          [x + s * (0.098 - Math.abs(j) * 0.021), y - 0.003, z + j * 0.061],
          [0.007, 0.007, 0.007],
          0,
          6,
          4
        )
    }
  }
  p.rod(skin[2], [0, 2.022, -0.251], [0, 2.155, -0.328], 0.074, 0.066, 10)
  p.loft(
    red,
    [
      [2.042, 0.142, 0.106, -0.248],
      [2.078, 0.105, 0.096, -0.288],
      [2.115, 0.083, 0.081, -0.316],
    ],
    12,
    true
  )
  p.cord(
    saffron,
    [
      [-0.071, 2.095, -0.362],
      [0, 2.04, -0.384],
      [0.108, 2.059, -0.324],
    ],
    0.019
  )
  // Two caps on a leather-clad dispatch case.
  const a: V = [0.181, 1.591, 0.171],
    b: V = [-0.182, 2.177, -0.102]
  const at = (u: number) => a.map((v, i) => v + (b[i] - v) * u) as V
  p.rod(0x602918, a, b, 0.065, 0.065, 14)
  for (const t of [-0.004, 0.053, 0.237, 0.791, 0.927, 0.987])
    p.rod(t < 0 || t > 0.97 ? trim : bronze, at(t), at(t + 0.021), 0.069, 0.069, 12)
  p.cord(
    leather,
    [
      [-0.171, 2.114, -0.067],
      [-0.135, 2.067, -0.263],
      [-0.121, 2.035, -0.344],
      [0.124, 1.697, -0.185],
      [0.179, 1.664, -0.096],
      [0.182, 1.615, 0.15],
    ],
    0.023
  )
  return p.geometry()
}

export function riderFace(kind = 2) {
  return portrait(kind).translate(0, 2.088, -0.331)
}

export function streamer() {
  const p = new Surface()
  for (let i = 0; i < 14; i++) {
    const band = (t: number, e: number): V => [
      0.029 + 0.023 * Math.sin(7 * t) + e * 0.016,
      2.06 + 0.05 * Math.sin(8 * t) - 0.098 * t + e * (0.064 - 0.022 * t),
      -0.245 + 0.963 * t,
    ]
    const a = i / 14,
      b = (i + 1) / 14
    p.panel(red, band(a, 0), band(b, 0), band(b, 1), band(a, 1))
    p.panel(saffron, band(a, 0.84), band(b, 0.84), band(b, 1), band(a, 1))
  }
  return p.geometry()
}
