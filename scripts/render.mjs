import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { createServer } from 'vite'
const slug = process.argv[2] || 'droplet'
if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Invalid slug')
const fps = 24
execFileSync('ffmpeg', ['-version'])
mkdirSync('exports', { recursive: true })
const stamp = new Date()
  .toISOString()
  .replace(/[^0-9]/g, '')
  .slice(0, 14)
const target = 'exports/' + slug + '-' + stamp + '.mp4'
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
})
const tmp = mkdtempSync(join(tmpdir(), 'atlas-'))
const movie = join(tmp, 'video.mp4'),
  pcm = join(tmp, 'track.pcm')
let browser, encoder
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage()
  let fault
  page.on('pageerror', (e) => (fault = e))
  page.on('console', (m) => {
    if (m.type() === 'error') fault = new Error(m.text())
  })
  await page.route('**/render.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
  )
  await page.goto(server.resolvedUrls.local[0] + 'render.html')
  const frames = await page.evaluate(
    async ([slug, fps]) => {
      const { prepare } = await import('/src/render.ts')
      window.movie = await prepare(slug, 1920, 1080, fps)
      return window.movie.frames
    },
    [slug, fps]
  )
  encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-r',
      String(fps),
      '-i',
      '-',
      '-an',
      '-vf',
      'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-c:v',
      'libx264',
      '-crf',
      '15',
      '-preset',
      'veryfast',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-colorspace',
      'bt709',
      movie,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  )
  const finished = once(encoder, 'close')
  encoder.stdin.on('error', (err) => (fault = err))
  for (let i = 0; i < frames; i++) {
    const jpeg = await page.evaluate((frame) => window.movie.frame(frame), i)
    if (fault) throw fault
    if (!encoder.stdin.write(Buffer.from(jpeg, 'base64'))) await once(encoder.stdin, 'drain')
    if (i % (fps * 12) === 0) console.log(i + '/' + frames)
  }
  encoder.stdin.end()
  if ((await finished)[0] !== 0) throw new Error('Video encoding failed')
  const sound = await page.evaluate(() => window.movie.audio())
  writeFileSync(pcm, Buffer.from(sound, 'base64'))
  execFileSync('ffmpeg', [
    '-n',
    '-loglevel',
    'error',
    '-i',
    movie,
    '-f',
    's16le',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-i',
    pcm,
    '-c:v',
    'copy',
    '-af',
    'volume=3dB',
    '-c:a',
    'aac',
    '-b:a',
    '224k',
    '-movflags',
    '+faststart',
    target,
  ])
  console.log(target)
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill()
  await browser?.close()
  await server.close()
  rmSync(tmp, { recursive: true, force: true })
}
