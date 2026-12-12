import { parseArgs } from 'node:util'
import { validateRender, renderMovie } from './render-movie.mjs'
const controller = new AbortController()
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => controller.abort())
try {
  const { values, positionals } = parseArgs({
    options: Object.fromEntries(
      ['start', 'end', 'width', 'height', 'fps', 'pose', 'motion'].map((key) => [
        key,
        { type: 'string' },
      ])
    ),
    allowPositionals: true,
  })
  if (positionals.length > 1) throw new Error('每次只能导出一个剧集')
  const options = { slug: positionals[0] ?? 'droplet' }
  for (const [key, val] of Object.entries(values))
    options[key] = key === 'pose' ? JSON.parse(val) : key === 'motion' ? val : Number(val)
  let previous = -1
  const name = await renderMovie(validateRender(options), controller.signal, (n) => {
    const pct = Math.floor(n * 20) * 5
    if (pct !== previous) console.log(pct + '%')
    previous = pct
  })
  console.log('exports/' + name)
} catch (err) {
  console.error(controller.signal.aborted ? '已取消导出' : err.message)
  process.exitCode = controller.signal.aborted ? 130 : 1
}
