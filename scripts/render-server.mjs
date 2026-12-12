import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { validateRender, renderMovie, outputDirectory } from './render-movie.mjs'

const local = /^(?:127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/
function permitted(req) {
  const host = req.headers.host
  if (!local.test(req.socket.localAddress) || !local.test(req.socket.remoteAddress)) return false
  if (!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) return false
  const origin = (req.socket.encrypted ? 'https' : 'http') + '://' + host
  const port = Number(new URL(origin).port || (req.socket.encrypted ? 443 : 80))
  if (port !== req.socket.localPort) return false
  if (req.headers['sec-fetch-site'] === 'cross-site') return false
  if (req.method !== 'GET' || req.headers.origin) return req.headers.origin === origin
  return true
}

function reply(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data))
}

async function body(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
    throw new Error('请使用 JSON 传入导出参数')
  let raw = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 4096) throw new Error('导出参数过长')
  }
  try {
    return JSON.parse(raw)
  } catch {
    throw new Error('导出参数格式无效')
  }
}

async function sendClip(res, filename) {
  const file = await open(join(outputDirectory, filename), constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const info = await file.stat()
    if (!info.isFile()) throw new Error('导出文件不可用')
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Disposition': 'attachment; filename="' + filename + '"',
      'Content-Length': info.size,
    })
    await pipeline(file.createReadStream(), res)
  } finally {
    await file.close()
  }
}

function publicError(err) {
  const message = String(err?.message)
  if (message.includes('Chrome') || message.includes('chromium') || message.includes('chrome'))
    return '无法启动 Google Chrome，请检查本机安装'
  if (err?.code === 'ENOSPC') return '磁盘空间不足'
  if (message.includes('WebGL')) return '无法创建 WebGL 场景，请检查图形加速设置'
  // Playwright messages can include local filesystem paths and stack traces.
  const known = message.match(
    /(?:该剧集尚未制作|请在本集时长内选择至少一帧画面|请安装 FFmpeg 后再导出|无法启动 FFmpeg|视频编码中断|FFmpeg 编码失败，请检查 libx264 和磁盘空间|图形设备暂时不可用，请降低导出分辨率)/
  )
  return known?.[0] ?? '导出失败，请查看本地服务终端'
}

function install(server) {
  const jobs = new Map()
  let active
  server.httpServer?.once('close', () => active?.abort())

  async function handle(req, res) {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (!permitted(req)) return reply(res, 403, { error: '仅可从本机同源页面操作' })
    const path = req.url.split('?')[0]
    if (req.method === 'POST' && path === '/__atlas/render') {
      let options
      try {
        options = validateRender(await body(req))
      } catch (err) {
        return reply(res, 400, { error: err.message })
      }
      if (active) return reply(res, 409, { error: '已有片段正在导出，请稍后重试' })
      const id = randomUUID(),
        controller = new AbortController()
      const job = { status: 'rendering', progress: 0 }
      active = controller
      if (jobs.size >= 48) jobs.delete(jobs.keys().next().value)
      jobs.set(id, job)
      const timeout = setTimeout(() => controller.abort('timeout'), 30 * 60 * 1000)
      renderMovie(options, controller.signal, (progress) => {
        job.progress = progress
      })
        .then((filename) => {
          job.filename = filename
          job.status = 'done'
        })
        .catch((err) => {
          if (controller.signal.aborted && controller.signal.reason !== 'timeout') {
            job.status = 'cancelled'
            return
          }
          job.status = 'failed'
          job.error = controller.signal.aborted ? '导出超时，请缩短片段或降低分辨率' : publicError(err)
          console.error('[atlas] export failed:', err)
        })
        .finally(() => {
          clearTimeout(timeout)
          active = undefined
        })
      return reply(res, 202, { id })
    }
    const match = path.match(/^\/__atlas\/render\/([0-9a-f-]{36})(\/file)?$/)
    const job = match && jobs.get(match[1])
    if (!job) return reply(res, 404, { error: '找不到此导出任务' })
    if (req.method === 'GET') {
      if (!match[2]) return reply(res, 200, job)
      if (job.status !== 'done') return reply(res, 409, { error: '片段尚未完成' })
      return sendClip(res, job.filename)
    }
    if (req.method === 'DELETE' && !match[2]) {
      if (job.status === 'rendering') active?.abort()
      return reply(res, 202, job)
    }
    return reply(res, 405, { error: '不支持此操作' })
  }
  server.middlewares.use((req, res, next) => {
    if (!req.url?.startsWith('/__atlas/render')) return next()
    handle(req, res).catch(() => {
      if (!res.headersSent) reply(res, 404, { error: '导出文件不可用' })
      else res.destroy()
    })
  })
}

export function renderPlugin() {
  return {
    name: 'atlas-local-mp4',
    configureServer: install,
    configurePreviewServer: install,
  }
}
