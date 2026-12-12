import { Tailor, type Point, hair, wine, ink, bronze, cos, sin, PI } from './operator-geometry.ts'
export const skin = [0xad7352, 0xc68b65, 0x996247]

// Neck pivot at y=1.505. A simplified skull with denser cross sections
// around the nose, brow, orbital sockets, lips and the angle of the jaw.
export function portrait(kind: number) {
  const head = new Tailor()
  const tone = skin[kind]
  const broad = [1, 0.964, 1.03][kind]
  const profile = [
    // y, breadth, front depth, back depth, nasal relief, tone
    [0.013, 0.027, 0.075, 0.004, 0, 0.63],
    [0.02, 0.039, 0.09, 0.021, 0, 0.87],
    [0.034, 0.057, 0.094, 0.053, 0, 0.99],
    [0.045, 0.063, 0.09, 0.069, 0, 0.83],
    [0.056, 0.065, 0.095, 0.077, 0, 0.96],
    [0.064, 0.066, 0.096, 0.081, 0, 0.9],
    [0.074, 0.069, 0.091, 0.086, 0, 0.98],
    [0.079, 0.071, 0.089, 0.09, 0.013, 0.72],
    [0.088, 0.072, 0.089, 0.093, 0.025, 0.98],
    [0.096, 0.075, 0.089, 0.097, 0.019, 1],
    [0.109, 0.078, 0.089, 0.099, 0.013, 1.08],
    [0.122, 0.078, 0.086, 0.101, 0.012, 0.77],
    [0.133, 0.077, 0.086, 0.102, 0.008, 0.88],
    [0.139, 0.078, 0.091, 0.102, 0.005, 0.96],
    [0.151, 0.078, 0.093, 0.1, 0, 1.02],
    [0.17, 0.078, 0.092, 0.098, 0, 0.92],
    [0.189, 0.076, 0.085, 0.095, 0, 0.85],
    [0.208, 0.067, 0.068, 0.081, 0, 0.83],
    [0.229, 0.037, 0.037, 0.044, 0, 0.77],
  ]
  // The face is flatter than a cross section of the cranium.
  const front = (a: number) => Math.sign(a) * Math.abs(a) ** 0.57
  const angles = Array.from({ length: 40 }, (_, i) => {
    const u = (i > 20 ? i - 40 : i) / 20
    return PI * u * (0.31 + 0.69 * Math.abs(u))
  })
  let last: number[] = []
  for (const [y, rx, rz, back, nose, light] of profile) {
    const row = angles.map((a) => {
      const x = rx * broad * sin(a)
      const c = cos(a)
      const d = c > 0 ? rz * front(c) : back * c
      const ridge = Math.exp(-((x / 0.011) ** 2))
      const socket = Math.exp(-(((Math.abs(x) - 0.032) / 0.019) ** 2) - ((y - 0.123) / 0.011) ** 2)
      return head.vertex(
        [x, y, -d - (c > 0 ? nose * ridge - 0.003 * socket : 0)],
        tone,
        (0.49 + 0.51 * light) * (1 - 0.39 * socket)
      )
    })
    if (last.length) head.connect(last, row)
    last = row
  }
  for (const s of [-1, 1]) {
    const x = s * 0.032 * broad
    head.oval([s * 0.077 * broad, 0.103, 0.001], [0.013, 0.029, 0.016], tone)
    head.oval([s * 0.085 * broad, 0.105, -0.006], [0.006, 0.018, 0.009], 0x884e38, 6, 3)
    // Sclera, iris and lids under the brow ridge.
    head.oval([x, 0.123, -0.0798], [0.015, 0.0044, 0.0052], 0xb99c7d, 8)
    head.oval([x, 0.123, -0.084], [0.0045, 0.0042, 0.0019], 0x291e16, 9, 4)
    head.oval([x - 0.0004, 0.1232, -0.085], [0.0025, 0.0026, 0.0013], 0x161313, 6, 3)
    head.oval([x - 0.0017, 0.124, -0.0861], [0.0007, 0.00065, 0.00054], 0xdaae87, 5, 3)
    const inner: Point = [s * 0.016, 0.122, -0.0855],
      outer: Point = [s * 0.047, 0.125, -0.076]
    head.cord(inner, [x, 0.126, -0.085], 0.001, 0x422e23, 4, 0.0017)
    head.cord([x, 0.126, -0.085], outer, 0.0017, 0x422e23, 4, 0.0007)
    head.cord(inner, [x, 0.119, -0.084], 0.0007, 0x693b2b, 4, 0.00084)
    head.cord([x, 0.119, -0.084], outer, 0.00084, 0x693b2b, 4, 0.00034)
    head.cord([s * 0.021, 0.127, -0.085], [x, 0.129, -0.0835], 0.00049, 0x663726, 4, 0.00083)
    head.cord([x, 0.129, -0.0835], [s * 0.046, 0.128, -0.076], 0.00083, 0x663726, 4, 0.0004)
    const peak: Point = [s * 0.04 * broad, 0.139, -0.086]
    head.cord([s * 0.012, 0.135, -0.091], peak, 0.003, hair, 5, 0.0033)
    head.cord(peak, [s * 0.058 * broad, 0.136, -0.074], 0.0039, hair, 5, 0.001)
    head.oval([s * 0.009, 0.084, -0.096], [0.008, 0.007, 0.006], tone, 8, 4)
    head.oval([s * 0.008, 0.081, -0.101], [0.0038, 0.0016, 0.002], 0x522a1a, 7, 3)
    head.cord([0, 0.056, -0.096], [s * 0.02, 0.059, -0.093], 0.0024, 0x995035, 5, 0.0005)
    head.cord([0, 0.061, -0.097], [s * 0.021, 0.059, -0.093], 0.002, 0x583127, 5, 0.0007)
    if (kind !== 1) {
      for (let i = 0; i < 7; i++) {
        const x0 = s * (0.004 + i * 0.0026)
        head.cord(
          [x0, 0.072 - i * 0.0004, -0.096],
          [x0 + s * 0.009, 0.064 - i * 0.0007, -0.097 + i * 0.0006],
          0.0008,
          hair,
          3,
          0.00015
        )
      }
      head.cord([s * 0.003, 0.071, -0.095], [s * 0.025, 0.065, -0.092], 0.0039, hair, 5, 0.0026)
      head.cord([s * 0.025, 0.065, -0.092], [s * 0.03, 0.049, -0.087], 0.0026, hair, 5, 0.0006)
    }
  }
  if (kind === 2) {
    head.loft(
      [
        [-0.011, 0.005, 0.005, 0, -0.08],
        [0.01, 0.02, 0.017, 0, -0.079],
        [0.033, 0.027, 0.014, 0, -0.082],
        [0.046, 0.016, 0.006, 0, -0.089],
      ],
      8,
      hair
    )
  }
  // The cap follows the temporal hairline and rises above the forehead.
  head.loft(
    [
      [0.081, 0.076, 0.095],
      [0.111, 0.083, 0.106],
      [0.175, 0.085, 0.102],
      [0.211, 0.074, 0.09],
      [0.234, 0.052, 0.064],
      [0.244, 0.019, 0.032],
    ],
    24,
    hair,
    true,
    (p, a, j) => {
      if (j < 2) p[1] += (j === 0 ? 0.111 : 0.091) * Math.max(0, cos(a)) ** 0.48
      if (j === 2) p[1] += 0.04 * Math.max(0, cos(a))
      if (j === 0) p[1] -= 0.019 * Math.max(0, -cos(a))
      return 0.85 + 0.25 * cos(11 * a)
    }
  )
  for (const s of [-1, 1])
    head.cord([s * 0.076, 0.16, -0.039], [s * 0.075, 0.092, -0.027], 0.013, hair, 6, 0.005)
  const offset = kind === 1 ? 0.032 : 0
  if (kind !== 1) {
    head.loft(
      [
        [0.161, 0.088, 0.114],
        [0.17, 0.089, 0.115],
        [0.184, 0.088, 0.114],
      ],
      20,
      kind === 2 ? wine : ink,
      false,
      (p, a) => {
        p[1] -= 0.028 * (1 - cos(a))
        p[2] += 0.005 * cos(a)
        return 0.88 + 0.1 * sin(7 * a)
      }
    )
    head.loft(
      [
        [0.16, 0.089, 0.114],
        [0.162, 0.09, 0.115],
      ],
      20,
      0x46241d,
      false,
      (p, a) => {
        p[1] -= 0.028 * (1 - cos(a))
        p[2] += 0.005 * cos(a)
        return 0.93
      }
    )
    for (const s of [-1, 1])
      head.cord([0, 0.108, 0.104], [s * 0.033, 0.026, 0.09], 0.013, wine, 4, 0.009)
  }
  const cx = 0.016 + offset
  head.loft(
    [
      [0.226, 0.023, 0.023, cx, 0.004],
      [0.249, 0.03, 0.029, cx, 0.011],
      [0.262, 0.034, 0.031, cx, 0.015],
      [0.279, 0.026, 0.027, cx, 0.015],
      [0.287, 0.012, 0.011, cx, 0.007],
    ],
    10,
    hair,
    true,
    (_, a) => 0.8 + 0.28 * sin(4 * a)
  )
  head.loft(
    [
      [0.241, 0.031, 0.033, cx, 0.012],
      [0.249, 0.033, 0.035, cx, 0.012],
      [0.253, 0.032, 0.034, cx, 0.012],
    ],
    11,
    kind === 1 ? wine : 0x744830,
    false
  )
  head.cord([cx - 0.046, 0.258, 0.013], [cx + 0.049, 0.263, 0.013], 0.0039, bronze, 5, 0.002)
  return head.build()
}
