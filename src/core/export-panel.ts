import '../export.css'
import { chapterAt, clamp, clock, two } from './time'
import type { Pose } from './free'
import type { Clip } from './clip'
import type { Episode } from './types'

const endpoint = '/__atlas/render'
// The encoder is provided by the local Vite server and accepts loopback requests only.
export const previewOnly =
  import.meta.env.MODE === 'pages' || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const fps = 24
const unavailable = '此页面没有本地导出服务。请在项目目录运行 npm run dev，打开本机地址后重试。'

type Job = {
  status: 'rendering' | 'done' | 'cancelled' | 'failed'
  progress: number
  error?: string
  filename?: string
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000), ...init })
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error(unavailable)
  const data = await response.json()
  if (!response.ok)
    throw new Error(
      init?.method === 'POST' && response.status === 404 ? unavailable : data.error || unavailable
    )
  return data
}

export function createExportPanel(
  episode: Episode,
  read: () => { time: number; pose?: Pose },
  toast: (text: string) => void,
  screen: (clip: Clip) => void
) {
  const { duration, chapters } = episode.film!
  // Keep the same controls while the shared dialog switches to other panels.
  const form = document.createElement('form')
  form.className = 'clip'
  form.noValidate = true
  form.innerHTML = `
    <fieldset>
      <div class="clip-line"><b>片段范围</b><button class="from-here" type="button">从当前帧开始</button><output></output></div>
      <div class="clip-choices" role="radiogroup" aria-label="片段范围">
        <label><input type="radio" name="range" value="full">整片</label>
        <label><input type="radio" name="range" value="chapter" checked>章节</label>
        <label><input type="radio" name="range" value="custom">自定义</label>
      </div>
      <select aria-label="选择章节"></select>
      <div class="clip-seconds" hidden>
        <label>起点（秒）<input type="number" name="start" min="0" max="${duration}" step="any" inputmode="decimal"></label>
        <label>终点（秒）<input type="number" name="end" min="0" max="${duration}" step="any" inputmode="decimal"></label>
      </div>
      <div class="clip-timeline" aria-hidden="true"><i></i></div>
      <div class="clip-times"><time>00:00</time><time>${clock(duration)}</time></div>
      <div class="clip-line"><b>镜头</b></div>
      <div class="clip-choices" role="radiogroup" aria-label="镜头">
        <label><input type="radio" name="camera" value="director" checked>导演运镜</label>
        <label><input type="radio" name="camera" value="fixed">固定</label>
        <label><input type="radio" name="camera" value="orbit">环绕</label>
        <label><input type="radio" name="camera" value="push">推近</label>
      </div>
      <p class="clip-explain"></p>
      ${previewOnly ? '' : `
      <div class="clip-line"><b>分辨率</b><span>MP4 · 24 fps · 含声音</span></div>
      <div class="clip-choices" role="radiogroup" aria-label="分辨率">
        <label><input type="radio" name="height" value="720">720p</label>
        <label><input type="radio" name="height" value="1080" checked>1080p</label>
      </div>`}
    </fieldset>
    <div class="clip-result" role="status" hidden>
      <div class="clip-line"><b>最近导出</b><a download>下载 MP4 ↓</a></div>
      <p></p>
    </div>
    <div class="clip-task" hidden>
      <div class="clip-line"><b>正在导出</b><span></span></div>
      <progress max="1" value="0" aria-label="导出进度"></progress>
    </div>
    <p class="clip-note" role="status"></p>
    <div class="clip-actions">
      <button type="button" class="watch">预览</button>
      <button type="submit">开始导出</button>
      <button type="button" class="cancel" hidden>取消导出</button>
    </div>`

  const el = <T extends HTMLElement = HTMLElement>(selector: string) => form.querySelector<T>(selector)!
  const fields = el<HTMLFieldSetElement>('fieldset')
  const chapter = el<HTMLSelectElement>('select')
  const start = el<HTMLInputElement>('[name=start]')
  const end = el<HTMLInputElement>('[name=end]')
  const custom = el('.clip-seconds')
  const fixed = el<HTMLInputElement>('[value=fixed]')
  const selection = el('.clip-timeline i')
  const note = el('.clip-note')
  const submit = el<HTMLButtonElement>('button[type=submit]')
  submit.hidden = previewOnly
  const cancel = el<HTMLButtonElement>('.cancel')
  const watch = el<HTMLButtonElement>('.watch')
  const here = el<HTMLButtonElement>('.from-here')
  const chosen = () => el<HTMLInputElement>('[name=camera]:checked').value
  function framing() {
    return chosen() === 'director' ? {} : { pose, motion: chosen() as Clip['motion'] }
  }
  here.onclick = () => {
    const time = Math.min(duration - 1 / fps, read().time)
    el<HTMLInputElement>('[value=custom]').checked = true
    start.value = String(Math.floor(time * 100) / 100)
    end.value = String(Math.min(duration, Math.round((time + 4) * 100) / 100))
    preview()
  }
  watch.onclick = () => {
    const [start, end] = interval()
    screen({ start, end, ...framing() })
  }
  const progress = el<HTMLProgressElement>('progress')
  const link = el<HTMLAnchorElement>('a')
  const trigger = document.getElementById('export')
  let pose: Pose | undefined
  let cancelling = false
  let failure = ''

  chapters.forEach((c, i) => {
    const finish = chapters[i + 1]?.start ?? duration
    chapter.add(new Option(`${two(i + 1)}　${c.title}　 ${clock(c.start)} – ${clock(finish)}`))
    const tick = document.createElement('span')
    tick.style.left = (c.start / duration) * 100 + '%'
    el('.clip-timeline').append(tick)
  })

  function message(text = '', error = false) {
    note.textContent = text || (previewOnly ? '导出 MP4 请在本机运行项目。' : '')
    note.classList.toggle('invalid', error)
  }

  function interval() {
    return el<HTMLInputElement>('[value=full]').checked
      ? [0, duration]
      : [start.valueAsNumber, end.valueAsNumber]
  }

  function preview() {
    const kind = el<HTMLInputElement>('[name=range]:checked').value
    chapter.hidden = kind !== 'chapter'
    custom.hidden = kind !== 'custom'
    if (kind === 'chapter') {
      const index = chapter.selectedIndex
      start.valueAsNumber = chapters[index].start
      end.valueAsNumber = chapters[index + 1]?.start ?? duration
    }
    const [a, b] = interval()
    const valid = a >= 0 && b <= duration && (b - a) * fps >= 1 - 1e-8
    submit.disabled = !valid
    selection.hidden = !valid
    if (valid) {
      selection.style.left = (a / duration) * 100 + '%'
      selection.style.width = ((b - a) / duration) * 100 + '%'
    }
    el('output').textContent = valid ? `${Number((b - a).toFixed(3))} 秒` : '—'
    watch.disabled = !valid
    el('.clip-explain').textContent = !pose
      ? '在自由探索中取景，可解锁自选机位运镜。'
      : (
          {
            director: '使用原片的镜头运动与切换。',
            fixed: '固定当前机位，场景随时间推进。',
            orbit: '从当前角度开始，绕取景中心缓慢旋转约 30°。',
            push: '缓慢收窄视角，放大取景中心的细节。',
          } as Record<string, string>
        )[chosen()]
    message(
      valid ? failure : `请在 0 到 ${duration} 秒内选择至少一帧，终点须晚于起点。`,
      !valid || !!failure
    )
  }
  form.oninput = () => {
    failure = ''
    preview()
  }

  function busy(on: boolean) {
    fields.disabled = watch.hidden = submit.hidden = on
    cancel.hidden = el('.clip-task').hidden = !on
    el('.clip-result').hidden = on || !link.hasAttribute('href')
    if (trigger) {
      if (on) trigger.dataset.busy = 'true'
      else delete trigger.dataset.busy
    }
  }

  cancel.onclick = () => {
    cancelling = cancel.disabled = true
    cancel.textContent = '正在取消…'
  }

  form.onsubmit = async (event) => {
    event.preventDefault()
    if (previewOnly || fields.disabled || submit.disabled) return
    failure = ''
    const [from, to] = interval()
    const height = Number(el<HTMLInputElement>('[name=height]:checked').value)
    const options = {
      slug: episode.id,
      start: from,
      end: to,
      width: height === 720 ? 1280 : 1920,
      height,
      fps,
      ...framing(),
    }
    progress.value = 0
    el('.clip-task span').textContent = '0%'
    cancelling = cancel.disabled = false
    cancel.textContent = '取消导出'
    busy(true)
    message('可关闭面板，稍后从导出入口查看进度。')
    try {
      const { id } = await request<{ id: string }>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(options),
      })
      if (!id) throw new Error(unavailable)
      const url = `${endpoint}/${encodeURIComponent(id)}`
      // A cancellation request is acknowledged before the encoder actually stops.
      let sent = false
      while (true) {
        if (cancelling && !sent) {
          await request(url, { method: 'DELETE' })
          sent = true
        }
        const job = await request<Job>(url)
        if (job.status === 'cancelled') {
          message('已取消导出。')
          break
        }
        if (job.status === 'done') {
          link.href = url + '/file'
          link.download = job.filename ?? ''
          el('.clip-result p').textContent = `已保存在项目的 exports/${link.download}`
          message()
          if (!form.closest('dialog[open]')) toast('导出完成，可在导出面板下载')
          break
        }
        if (job.status !== 'rendering') throw new Error(job.error || '导出失败，请稍后重试。')
        progress.value = clamp(job.progress)
        el('.clip-task span').textContent = Math.floor(progress.value * 100) + '%'
        await new Promise((resolve) => setTimeout(resolve, 650))
      }
    } catch (error) {
      failure =
        error instanceof Error && !(error instanceof TypeError || error instanceof DOMException)
          ? error.message
          : '无法连接本地导出服务，请检查本机服务是否在运行。'
      message(failure, true)
      if (!form.closest('dialog[open]')) toast('导出失败，请查看导出面板')
    } finally {
      busy(false)
    }
  }

  return (panel: HTMLElement) => {
    panel.replaceChildren(form)
    if (fields.disabled) return
    const current = read()
    pose = current.pose
    for (const field of form.querySelectorAll<HTMLInputElement>('[name=camera]'))
      field.disabled = field.value !== 'director' && !pose
    fixed.checked = !!pose
    if (!pose) el<HTMLInputElement>('[value=director]').checked = true
    el<HTMLInputElement>('[value=chapter]').checked = true
    chapter.selectedIndex = chapterAt(chapters, current.time)
    preview()
  }
}
