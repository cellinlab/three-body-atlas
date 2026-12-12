import { smooth } from '../../core/time.ts'

// 100 x 100 parade squares, with 25 independent 8-bit adders per square.
// Each bit occupies five consecutive three-person gates, facing north (-Z).
export const columns = 2500,
  rows = 4000,
  gates = columns * rows
export const ops = ['异或', '与', '异或', '与', '或']
export const tick = 1.19,
  response = 0.65,
  raise = 0.4
// The final OR gate on the lane observed in the overhead shot.
export const landing = { col: 2065, row: 3399 }
export const exampleX = -6,
  exampleZ = -32
export const cx = (col: number) =>
  (col < 1250 ? -1 : 1) *
  (48 + Math.floor(Math.abs(col - 1249.5) / 25) * 59.04 + 2.52 + (Math.abs(col - 1249.5) % 25) * 2.16)
export const cz = (row: number) => Math.floor(row / 40) * 60 - 2998 + ((row % 40) + 0.5) * 1.4
export const memberX = [-0.54, 0.54, 0],
  memberZ = [-0.35, -0.35, 0.35]
export function signalTime(col: number, row: number) {
  // A drum wave travels at the speed of sound, then each stage waits for
  // both input flags, the operator's reaction, and the output motion.
  return 9 + Math.hypot(cx(col) + 4.4, 13.4, cz(row - (row % 40)) + 5.748) / 340 + (row % 40) * tick
}
export function closestGate(x: number, z: number) {
  if (Math.abs(x) < 47 || Math.abs(x) > 3000 || Math.abs(z) > 3000) return -1
  const u = Math.abs(x) - 48
  const c = Math.max(0, Math.floor(u / 59.04))
  const k = c * 25 + Math.min(24, Math.max(0, Math.floor((u - c * 59.04 - 2.52) / 2.16)))
  const col = x < 0 ? 1249 - k : 1250 + k
  const block = Math.min(99, Math.floor((z + 3000) / 60))
  const row = block * 40 + Math.min(39, Math.max(0, Math.floor((z + 2998 - block * 60) / 1.4)))
  return row * columns + col
}
// Store three individual flags in the low bits. The high bits encode their
// population for area filtering when hundreds of people fall in one pixel.
const pack = (a: number, b: number, out: number) => 80 * (a + b + out) + 4 * a + 2 * b + out
export function add(a: number, b: number, emit?: (row: number, packed: number) => void) {
  let carry = 0,
    sum = 0
  for (let bit = 0; bit < 8; bit++) {
    const x = (a >> bit) & 1,
      y = (b >> bit) & 1
    const p = x ^ y,
      g = x & y,
      s = p ^ carry,
      h = p & carry,
      next = g | h
    emit?.(bit * 5, pack(x, y, p))
    emit?.(bit * 5 + 1, pack(x, y, g))
    emit?.(bit * 5 + 2, pack(p, carry, s))
    emit?.(bit * 5 + 3, pack(p, carry, h))
    emit?.(bit * 5 + 4, pack(g, h, next))
    sum |= s << bit
    carry = next
  }
  return sum + carry * 256
}
export function operands(col: number, block: number) {
  // Adjacent lanes carry related words. Wide aerial shots resolve the
  // underlying byte patterns as well as the spacing between operators.
  const i = Math.floor(col / 25),
    x = col % 25
  const bus = Math.imul((i >> 1) + block * 1117, 0x45d9f3b) >>> 12
  return [(bus + ((x >> 2) << 3) + x) & 255, ((bus >> 8) ^ (block * 13) ^ (x >> 2)) & 255]
}
export function createLogic() {
  const data = new Uint8Array(gates)
  for (let block = 0; block < 100; block++)
    for (let col = 0; col < columns; col++) {
      const [a, b] = operands(col, block)
      const base = block * 40 * columns + col
      add(a, b, (j, p) => {
        data[base + j * columns] = p
      })
    }
  return data
}
export const startBlack = (col: number, row: number) =>
  (Math.floor(col / 25) + Math.floor(row / 40)) & 1
export function gateLevel(data: Uint8Array, index: number, role: number, t: number) {
  const col = index % columns,
    row = Math.floor(index / columns)
  const idle = startBlack(col, row),
    flag = (data[index] >> (2 - role)) & 1
  const u = t - signalTime(col, row) - (role === 2 ? response : role * 0.055)
  return idle + (flag - idle) * smooth(0, raise, u)
}

// The three demonstrators cycle through a Gray-code truth table in the
// same absolute timeline used for the film, inspection and video export.
export const demoCodes = [0, 1, 3, 2]
export const demoTimes = [12, 15, 18, 21]
export const demoBit = (n: number, k: number) => (k === 0 ? n >> 1 : k === 1 ? n & 1 : Number(n === 3))
export function demonstration(t: number, role: number) {
  const cycle = Math.floor((t - 11) / 12)
  const step = Math.floor((t - 11 - cycle * 12) / 3)
  const dt = t - (11 + cycle * 12 + step * 3)
  const old = demoBit(demoCodes[(step + 3) % 4], role),
    value = demoBit(demoCodes[step], role)
  return old + (value - old) * smooth(0, 0.54, dt - (role === 2 ? 0.87 : 0))
}
export const example = [
  [1.2, -0.84],
  [-1.2, -0.84],
  [0, 1.02],
].map(([x, z]) => ({ x: x + exampleX, z: z + exampleZ }))
export const gateKey = (i: number) => 'gate:' + i
export function gateIndex(id: string) {
  if (!/^gate:\d+$/.test(id)) return -1
  const i = Number(id.slice(5))
  return id.startsWith('gate:') && Number.isSafeInteger(i) && i >= 0 && i < gates ? i : -1
}
// Recover the nine output flags, including overflow, directly from the
// same gates as the rendered operators. An unfinished column has no sum.
export function result(data: Uint8Array, col: number, block: number, t: number) {
  const row = block * 40
  if (t < signalTime(col, row + 39) + response + raise) return null
  const flag = (stage: number) => data[(row + stage) * columns + col] & 1
  let sum = flag(39) << 8
  for (let j = 0; j < 8; j++) sum |= flag(5 * j + 2) << j
  return sum
}
export function status(id: string, t: number, data: Uint8Array) {
  const i = gateIndex(id)
  const number = (n: number) => (n <= 0.001 ? '0' : n >= 0.999 ? '1' : '…')
  if (id === 'demo') {
    const [a, b, out] = [0, 1, 2].map((k) => number(demonstration(t, k)))
    const dt = (t + 1) % 3
    const pending = dt < 0.54 || (dt < 1.41 && ((a === '1' && b === '1') || out !== '0'))
    return {
      title: '与门 · 白 0 黑 1',
      detail: `入 ${a}　入 ${b}　→　${pending ? '等待' : '出 ' + out}`,
      choices: demoCodes.map((v, k) => ({
        name: v.toString(2).padStart(2, '0'),
        time: demoTimes[k] + 0.65,
        from: demoTimes[k] - 1,
        active: (t + 1) % 12 >= 3 * k && (t + 1) % 12 < 3 * k + 3,
      })),
    }
  }
  if (i < 0) return null
  const col = i % columns,
    row = Math.floor(i / columns),
    dt = t - signalTime(col, row)
  const [a, b, out] = [0, 1, 2].map((k) => number(gateLevel(data, i, k, t)))
  const block = Math.floor(row / 40)
  const pair = operands(col, block)
  const total = result(data, col, block, t)
  const next = row % 40 === 39 ? row - 39 : row + 1
  return {
    title: `第 ${Math.floor((row % 40) / 5) + 1} 位 · ${ops[row % 5]}门`,
    detail: `${pair[0]} + ${pair[1]}${total === null ? '' : ' = ' + total}　/　${
      dt < 0 ? '待命' : '入 ' + a + ' ' + b + ' → ' + (dt < response + raise ? '等待' : out)
    }`,
    choices: [
      {
        name: '看结果',
        from: signalTime(col, row) - 0.08,
        time: signalTime(col, row) + 1.12,
        active: false,
      },
      {
        name: next < row ? '回起点' : '下一门',
        target: gateKey(next * columns + col),
        time: signalTime(col, next) + 1.12,
        active: false,
      },
      { name: '总和', time: signalTime(col, block * 40 + 39) + 1.12, active: total !== null },
    ],
  }
}
