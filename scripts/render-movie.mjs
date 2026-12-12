import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  copyFileSync,
  writeFileSync,
  rmSync,
  constants,
  lstatSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

// Never take paths, server settings or encoder arguments from a request.
const root = fileURLToPath(new URL('../', import.meta.url))
export const outputDirectory = join(root, 'exports')
const point = (v) =>
  Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e8)
export function validateRender(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('需要提供导出参数')
  const { slug, start = 0, end, width = 1920, height = 1080, fps = 24, pose, motion } = input
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(slug))
    throw new Error('剧集编号无效')
  if (
    ![width, height].every((n) => Number.isInteger(n) && n >= 128 && n <= 3840 && n % 2 === 0) ||
    width * height > 3840 * 2160
  )
    throw new Error('分辨率需为偶数，总像素不可超过 4K')
  if (!Number.isInteger(fps) || fps < 1 || fps > 60) throw new Error('帧率应为 1 至 60 的整数')
  if (
    !Number.isFinite(start) ||
    start < 0 ||
    start >= 180 ||
    (end !== undefined && (!Number.isFinite(end) || end > 180 || (end - start) * fps < 1 - 1e-8))
  )
    throw new Error('导出时段无效，至少选择一帧画面')
  if (motion !== undefined && (!pose || !['fixed', 'orbit', 'push'].includes(motion)))
    throw new Error('镜头运动无效')
  if (pose !== undefined) {
    if (
      !pose ||
      !point(pose.eye) ||
      !point(pose.target) ||
      !Number.isFinite(pose.fov) ||
      pose.fov <= 0 ||
      pose.fov >= 179 ||
      pose.eye.every((x, i) => x === pose.target[i])
    )
      throw new Error('相机位置或视角无效')
  }
  return {
    slug,
    start,
    end,
    width,
    height,
    fps,
    motion,
    pose: pose && { eye: pose.eye, target: pose.target, fov: pose.fov },
  }
}

function ffmpeg(args, signal) {
  signal.throwIfAborted()
  const child = spawn('ffmpeg', ['-n', '-loglevel', 'error', ...args], {
    stdio: ['pipe', 'ignore', 'pipe'],
  })
  let forceStop
  const abort = () => {
    if (forceStop || child.exitCode !== null || child.signalCode) return
    // FFmpeg can be waiting on its input while there are no frames queued.
    child.stdin.destroy()
    child.kill('SIGTERM')
    forceStop = setTimeout(() => child.kill('SIGKILL'), 2500)
    forceStop.unref()
  }
  signal.addEventListener('abort', abort, { once: true })
  let fault
  // Close can precede the next frame if the encoder exits. Defer propagating
  // its error until the loop checks or awaits completion.
  const finished = new Promise((resolve) => {
    child.on('error', (e) => {
      fault = e.code === 'ENOENT' ? '请安装 FFmpeg 后再导出' : '无法启动 FFmpeg'
    })
    child.stdin.on('error', () => {
      fault ??= '视频编码中断'
    })
    child.stderr.on('data', (data) => {
      console.error(data.toString().slice(0, 500))
    })
    child.once('close', (code) => {
      clearTimeout(forceStop)
      signal.removeEventListener('abort', abort)
      if (code !== 0) fault ??= 'FFmpeg 编码失败，请检查 libx264 和磁盘空间'
      resolve()
    })
  })
  function check() {
    signal.throwIfAborted()
    if (fault) throw new Error(fault)
  }
  return {
    async write(data) {
      check()
      await new Promise((resolve) =>
        child.stdin.write(data, (err) => {
          if (err) fault ??= '视频编码中断'
          resolve()
        })
      )
      check()
    },
    async finish() {
      child.stdin.end()
      await finished
      check()
    },
    async stop() {
      if (child.exitCode === null) abort()
      await finished
    },
  }
}

export async function renderMovie(options, signal, progress) {
  signal.throwIfAborted()
  const { slug, fps, pose } = options
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
  const name = slug + '-' + stamp + (pose ? '-camera' : '') + '-' + randomUUID().slice(0, 8) + '.mp4'
  mkdirSync(outputDirectory, { recursive: true })
  if (!lstatSync(outputDirectory).isDirectory()) throw new Error('导出目录无效')
  const tmp = mkdtempSync(join(tmpdir(), 'atlas-'))
  const movie = join(tmp, 'video.mp4'),
    pcm = join(tmp, 'track.pcm'),
    result = join(tmp, 'final.mp4')
  let browser, server, encoder
  const abort = () => {
    void browser?.close().catch(() => {})
  }
  signal.addEventListener('abort', abort, { once: true })
  try {
    const [{ chromium }, { createServer }] = await Promise.all([import('playwright'), import('vite')])
    // The renderer must never register its own export API, invalidate the
    // interactive tab's dependency cache or reload while encoding a shot.
    server = await createServer({
      root,
      configFile: false,
      cacheDir: join(tmp, 'vite'),
      logLevel: 'error',
      optimizeDeps: { noDiscovery: true, include: [] },
      server: {
        host: '127.0.0.1',
        port: 0,
        hmr: false,
        watch: null,
        fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/exports/**'] },
      },
    })
    signal.throwIfAborted()
    await server.listen()
    signal.throwIfAborted()
    browser = await chromium.launch({ channel: 'chrome', headless: true, timeout: 30000 })
    signal.throwIfAborted()
    const page = await browser.newPage({ viewport: { width: options.width, height: options.height } })
    let fault
    page.on('pageerror', (err) => (fault = err))
    page.on('console', (m) => {
      if (m.type() === 'error') fault = new Error(m.text())
    })
    await page.route('**/render.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' })
    )
    await page.goto(server.resolvedUrls.local[0] + 'render.html')
    // Resolve the module in Chrome, not while Vite bundles its own config.
    const frames = await page.evaluate(
      async ({ path, opts }) => {
        const { prepare } = await import(path)
        window.movie = await prepare(opts)
        return window.movie.frames
      },
      { path: '/src/render.ts', opts: options }
    )
    progress(0.02)
    encoder = ffmpeg(
      [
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
      signal
    )
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      const jpeg = await page.evaluate((frame) => window.movie.frame(frame), i)
      if (fault) throw fault
      await encoder.write(Buffer.from(jpeg, 'base64'))
      progress(0.02 + ((i + 1) / frames) * 0.91)
    }
    await encoder.finish()
    const sound = await page.evaluate(() => window.movie.audio())
    if (fault) throw fault
    signal.throwIfAborted()
    writeFileSync(pcm, Buffer.from(sound, 'base64'))
    progress(0.97)
    encoder = ffmpeg(
      [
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
        result,
      ],
      signal
    )
    await encoder.finish()
    await browser.close()
    await server.close()
    browser = server = null
    signal.throwIfAborted()
    copyFileSync(result, join(outputDirectory, name), constants.COPYFILE_EXCL)
    progress(1)
    return name
  } finally {
    signal.removeEventListener('abort', abort)
    await encoder?.stop()
    await browser?.close().catch(() => {})
    await server?.close().catch(() => {})
    rmSync(tmp, { recursive: true, force: true })
  }
}
