import { Works, type P } from './architecture-mesh.ts'

const loess = 0xa77750,
  grey = 0x575553,
  facing = 0x666360,
  clay = 0xc29a68
const ink = 0x25222a,
  shadow = 0x1d1213,
  wood = 0x592821,
  red = 0x872c20,
  amber = 0xe0a35f
const slate = 0x30333b,
  eave = 0x424146

export function highTerrace(b: Works) {
  for (let tier = 0; tier < 4; tier++) {
    const y = tier * 3.25,
      w = 31.75 - tier * 2.78,
      d = 32 - tier * 2.65
    b.box(0, y + 0.155, 0, w, 0.31, d, grey, 1, 0.045)
    // The battered earthen core sits over a course of dark dressed stone.
    b.box(0, y + 1.57, 0, w - 0.17, 2.67, d - 0.17, loess, 1, 0.77)
    for (let j = 0; j < 5; j++) {
      const s = 0.17 + 2 * j * 0.154
      b.box(0, y + 0.5 + j * 0.53, 0, w - s, 0.51, d - s, loess, 0.89 + 0.15 * b.rand(), 0.149)
    }
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const n = 18 - tier
        for (let a = 0; a < n; a++) {
          const u = (a + 0.5) / n - 0.5
          const h = y + 0.175 + j * 0.304
          b.box(
            u * (w - 0.42),
            h,
            sign * (0.5 * d - 0.09 - 0.073 * j),
            (w - 0.42) / n - 0.02,
            0.284,
            0.21,
            grey,
            0.8 + 0.37 * b.rand()
          )
          b.box(
            sign * (0.5 * w - 0.09 - 0.073 * j),
            h,
            u * (d - 0.21),
            0.21,
            0.284,
            (d - 0.21) / n - 0.02,
            grey,
            0.86 + 0.3 * b.rand()
          )
        }
      }
      // Timber putlog holes and evenly spaced stone pilasters.
      for (let a = -4; a <= 4; a++) {
        const s = (a / 4) * 0.44
        b.box(w * s, y + 1.97, sign * (0.5 * d - 0.53), 0.23, 0.14, 0.08, shadow)
        b.box(sign * (0.5 * w - 0.53), y + 1.97, d * s, 0.08, 0.14, 0.23, shadow)
      }
    }
    b.box(0, y + 2.88, 0, w - 1.35, 0.24, d - 1.35, ink, 0.83)
    b.box(0, y + 3.062, 0, w - 1.18, 0.16, d - 1.18, facing)
    b.box(
      0,
      y + (tier === 3 ? 3.17 : 3.1875),
      0,
      w - 1.24,
      tier === 3 ? 0.09 : 0.125,
      d - 1.24,
      tier === 3 ? ink : clay,
      0.9,
      0.045
    )
    // Switchbacks permit believable tread depth without an endless ramp.
    const side = tier % 2 ? -1 : 1,
      z = -d * 0.5 - 0.82
    const N = 19
    if (tier > 0) {
      b.box(0, y - 1.6, z + 0.84, 10.47, 3.21, 3.26, grey, 0.58)
      for (let n = 0; n < 7; n++)
        for (let i = -4; i <= 4; i++) {
          if (side * i > 3) continue
          const rise = (3.25 * n) / 7 + 0.215
          const shift = n % 2 ? 0.168 : 0
          b.box(
            i * 1.121 + shift,
            y - 3.25 + rise,
            z - 0.795,
            1.102,
            0.449,
            0.061,
            facing,
            0.67 + 0.27 * b.rand()
          )
        }
    }
    for (let j = 0; j < N; j++) {
      const x = side * ((j + 0.5) / N - 0.5) * 6.8
      const h = ((j + 1) * 3.25) / N
      b.box(x, y + h * 0.5, z, 6.8 / N + 0.001, h, 1.58, grey, 0.69)
      b.box(x, y + h - 0.046, z, 6.8 / N + 0.018, 0.092, 1.61, facing, 1.22 + 0.12 * b.rand())
    }
    b.box(side * 4.31, y + 1.625, z + 1.23, 1.83, 3.25, 4.05, grey)
    b.box(side * 4.31, y + 3.176, z + 1.23, 1.88, 0.148, 4.08, facing, 1.28)
    for (let i = 0; i < 7; i++) {
      const h = y + 0.221 + i * 0.464
      b.box(side * 4.31, h, z - 0.808, 1.809, 0.44, 0.068, facing, 0.83 + 0.16 * b.rand())
      b.box(side * 5.24, h, z + 0.792, 0.071, 0.443, 3.171, facing, 0.79 + 0.19 * b.rand())
    }
    for (const o of [0, 1.57, 3.14]) {
      b.box(side * 5.128, y + 3.655, z - 0.714 + o, 0.158, 0.9, 0.155, facing, 1, 0.024)
      b.box(side * 5.128, y + 4.115, z - 0.714 + o, 0.174, 0.096, 0.166, clay, 0.91, 0.021)
    }
    for (const h of [0.37, 0.769]) {
      b.box(side * 5.128, y + 3.25 + h, z + 0.86, 0.119, 0.122, 3.2, grey)
      b.box(side * 4.278, y + 3.25 + h, z - 0.71, 1.718, 0.122, 0.118, grey)
    }
    for (let j = 0; j <= 4; j++) {
      const x = side * (-3.4 + j * 1.7)
      b.box(x, y + 0.475 + 0.8125 * j, z - 0.73, 0.143, 1.09, 0.143, grey, 1, 0.029)
      b.box(x, y + 1.028 + 0.8125 * j, z - 0.73, 0.159, 0.11, 0.159, clay, 1, 0.03)
    }
    b.rod([-side * 3.4, y + 0.89, z - 0.73], [side * 3.4, y + 4.14, z - 0.73], 0.069, grey, 6)
  }
  // Surface joints, top of slabs at exactly y = 13.
  for (let k = 0; k < 13; k++)
    for (let j = 0; j < 14; j++)
      b.box(
        (k - 6) * 1.65,
        12.983,
        (j - 6.5) * 1.6,
        1.64,
        0.034,
        1.59,
        0x92877a,
        0.89 + 0.16 * b.rand(),
        0.008
      )
  for (const sign of [-1, 1])
    for (let i = 0; i <= 10; i++) {
      const u = (i - 5) * 2.023
      const post = (x: number, z: number) => {
        b.box(x, 13.43, z, 0.232, 0.91, 0.232, facing, 1.19, 0.031)
        b.box(x, 13.095, z, 0.34, 0.185, 0.34, grey)
        b.box(x, 13.93, z, 0.31, 0.17, 0.31, grey, 1.18, 0.063)
      }
      if (i > 0 && i < 10) post(sign * 10.115, u)
      if (sign === 1 || i !== 3) post(u, sign * 10.115)
      if (i === 10) continue
      for (const h of [0.31, 0.78]) {
        b.box(sign * 10.115, 13 + h, u + 1.012, 0.132, 0.142, 2.04, grey, 1.23)
        if (sign === 1 || (i !== 2 && i !== 3))
          b.box(u + 1.012, 13 + h, sign * 10.115, 2.04, 0.142, 0.132, grey, 1.23)
      }
    }
}

function roof(b: Works, z: number, y: number, w: number, d: number, rise: number, upper: boolean) {
  // A hipped roof built as four curved planes. The eave lifts gently towards
  // the two corners of every face, while its upper edge is a single ridge.
  const ridge = w - d * 0.8
  for (let k = 0; k < 4; k++) {
    const wide = k % 2 === 0
    const s = k < 2 ? 1 : -1
    const width = wide ? w : d
    const count = Math.round((2 * width) / 0.235)
    function p(t: number, u: number, dy = 0): P {
      const a = s * (w * (1 - u) + ridge * u),
        c = s * d * (1 - u)
      const h = y + rise * (0.61 * u + 0.39 * u * u) + 0.53 * t ** 6 * (1 - u) ** 3 + dy
      return wide ? [a * t, h, z + c] : [a, h, z - c * t]
    }
    for (let i = 0; i < count; i++) {
      const x = -1 + (i * 2) / count,
        m = x + 2 / count
      const shade = 0.79 + b.rand() * 0.33
      for (let j = 0; j < 5; j++) {
        const u = j * 0.2,
          v = (j + 1) * 0.2
        const a = p(x, u),
          c = p(m, u),
          e = p(m, v),
          g = p(x, v)
        b.face(a, c, e, !wide && j === 4 ? null : g, slate, shade)
        if (i % 2 === 0 && (!upper || wide || j < 3)) b.rod(a, g, 0.052, eave, 5, 0.05, false, shade)
      }
      // The underside reads as dark rafter ends when seen from the ground.
      b.face(p(x, 0), p(x, 0, -0.17), p(m, 0, -0.17), p(m, 0), ink)
      b.face(p(x, 0, -0.17), p(x, 0.39, -0.2), p(m, 0.39, -0.2), p(m, 0, -0.17), wood, 0.66)
      b.rod(p(x, 0, -0.06), p(m, 0, -0.06), 0.071, eave, 5, 0.071, false)
      if (i % 2 === 0) {
        b.rod(p(x, 0.005, -0.115), p(x, -0.009, -0.115), 0.092, slate, 8)
        b.rod(p(x, 0.01, -0.205), p(x, 0.285, -0.23), 0.077, red, 4)
      }
    }
    for (let j = 0; j < 8; j++) {
      b.rod(p(-1, j / 8, 0.085), p(-1, (j + 1) / 8, 0.085), 0.154, ink, 7)
      b.rod(p(-1, j / 8, 0.176), p(-1, (j + 1) / 8, 0.176), 0.087, eave, 6)
    }
    const q = p(-1, 0, 0.14)
    b.rod(q, [q[0] * 1.015, q[1] + 0.37, z + (q[2] - z) * 1.027], 0.126, amber, 6, 0.043)
  }
  const t = y + rise
  b.box(0, t + 0.12, z, 2 * ridge + 0.35, 0.29, 0.33, slate)
  b.box(0, t + 0.297, z, 2 * ridge + 0.41, 0.104, 0.36, ink)
  for (const s of [-1, 1]) {
    b.box(s * ridge, t + 0.3, z, 0.69, 0.5, 0.4, eave, 1, 0.063)
    b.box(s * (ridge + 0.196), t + 0.62, z, 0.26, 0.28, 0.22, ink)
    b.rod([s * (ridge + 0.16), t + 0.69, z], [s * (ridge + 0.516), t + 0.952, z], 0.145, amber, 6, 0.04)
  }
}

function bracket(b: Works, x: number, y: number, z: number, size: number) {
  for (let i = 0; i < 3; i++) {
    const s = size * (1 + 0.41 * i)
    b.box(x, y + 0.105 + i * 0.15, z, s, 0.15, 0.48, wood)
    b.box(x, y + 0.175 + i * 0.15, z, 0.35, 0.14, s, red)
    for (const sign of [-1, 1]) {
      b.box(x + sign * s * 0.38, y + 0.225 + i * 0.15, z, 0.21, 0.16, 0.44, red)
      b.box(x, y + 0.225 + i * 0.15, z + sign * s * 0.38, 0.36, 0.15, 0.177, wood)
    }
  }
}
export function palace(b: Works) {
  const z = 5.28
  b.box(0, 13.13, z, 18, 0.25, 9.45, grey)
  b.box(0, 13.32, z, 17.63, 0.16, 9.09, facing)
  for (let j = 0; j < 3; j++) b.box(0, 13.06 + j * 0.12, 0.56 + j * 0.32, 6, 0.119, 0.659, clay, 0.87)
  b.box(0, 15.34, z, 15.7, 3.91, 6.19, shadow)
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const x = 2.62 * i,
        front = z + s * 4.16
      b.box(x, 13.58, front, 0.865, 0.352, 0.865, grey, 1, 0.1)
      b.rod([x, 13.71, front], [x, 17.43, front], 0.258, red, 12, 0.201)
      for (const h of [13.77, 14.11, 16.68]) {
        b.rod([x, h, front], [x, h + 0.127, front], h > 14.3 ? 0.223 : 0.269, ink, 12)
        b.rod([x, h + 0.045, front], [x, h + 0.086, front], h > 14.3 ? 0.23 : 0.271, amber, 12)
      }
      bracket(b, x, 16.81, front, 0.83)
      b.box(x, 15.24, z + s * 3.21, 0.187, 3.72, 0.19, wood)
    }
    for (let i = -3; i < 3; i++) {
      const x = (i + 0.5) * 2.62
      const wall = z + s * 3.19
      for (let j = -4; j <= 4; j++) {
        b.box(x + j * 0.258, 15.57, wall, 0.045, 2.24, 0.082, wood, 1.49)
      }
      for (let j = 0; j < 5; j++) b.box(x, 14.498 + j * 0.539, wall, 2.49, 0.051, 0.081, wood, 1.41)
      b.box(x, 13.977, wall, 2.456, 0.99, 0.09, red, 0.64)
      for (const side of [-1, 1]) {
        b.box(x + side * 0.585, 14.006, wall + s * 0.048, 1.08, 0.799, 0.057, wood, 0.82)
        b.box(x + side * 0.585, 14.006, wall + s * 0.08, 0.964, 0.688, 0.043, red, 0.62)
        if (i === -1 || i === 0)
          b.rod(
            [x + side * 0.094, 14.629, wall + s * 0.04],
            [x + side * 0.094, 14.629, wall + s * 0.148],
            0.066,
            amber,
            8
          )
      }
      b.box(x, 16.882, wall, 2.456, 0.247, 0.09, red)
    }
    b.box(0, 17.49, z + s * 4.16, 18.668, 0.389, 0.421, wood)
    b.box(0, 17.655, z + s * 4.16, 18.81, 0.094, 0.426, red)
    for (let i = -1; i <= 1; i++) {
      b.box(7.86 * s, 15.21, z + i * 2.32, 0.356, 3.65, 0.343, red)
      bracket(b, 7.86 * s, 16.82, z + i * 2.32, 0.807)
    }
    b.box(7.86 * s, 17.49, z, 0.42, 0.392, 9.937, wood)
    b.box(7.86 * s, 17.659, z, 0.45, 0.091, 9.945, red)
  }
  b.box(0, 17.762, z, 17.81, 0.32, 9.686, ink)
  roof(b, z, 17.746, 10.36, 5.856, 1.984, false)
  b.box(0, 19.412, z, 12.893, 1.525, 5.112, ink)
  for (const s of [-1, 1]) {
    for (let j = -8; j <= 8; j++) b.box(j * 0.748, 19.555, z + s * 2.59, 0.088, 0.896, 0.117, red, 1.2)
    for (let j = -3; j <= 3; j++) {
      b.box(j * 2.062, 19.44, z + s * 2.73, 0.239, 1.245, 0.267, red)
      bracket(b, j * 2.062, 19.614, z + s * 2.73, 0.638)
    }
  }
  b.box(0, 20.194, z, 13.804, 0.223, 5.989, wood)
  roof(b, z, 20.343, 7.748, 3.77, 2.005, true)
}
