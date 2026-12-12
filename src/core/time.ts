export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export function smooth(lo: number, hi: number, t: number) {
  const x = clamp((t - lo) / (hi - lo))
  return x * x * (3 - 2 * x)
}
export const two = (n: number) => String(n).padStart(2, '0')
export const clock = (t: number) => two(Math.floor(t / 60)) + ':' + two(Math.floor(t % 60))
export function chapterAt(chapters: { start: number }[], t: number) {
  const next = chapters.findIndex((c) => c.start > t)
  return next < 0 ? chapters.length - 1 : Math.max(0, next - 1)
}
export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
