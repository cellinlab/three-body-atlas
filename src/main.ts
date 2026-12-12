import './style.css'
import { WebGLRenderer } from 'three'
import { catalog } from './episodes/catalog'
import './controls.css'
import { clipPose, type Clip } from './core/clip'
import { createExplorer } from './core/explore'
import { createExportPanel, previewOnly } from './core/export-panel'
import { Score } from './core/score'
import { chapterAt, clamp, clock, two } from './core/time'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const btn = (id: string) => get<HTMLButtonElement>(id)
const stage = get('stage')
const canvas = document.querySelector('canvas')!
const dialog = document.querySelector('dialog')!
const seek = get<HTMLInputElement>('seek')
const scrub = seek.parentElement!
const hint = get('hint')
const loading = get('loading')
const query = new URLSearchParams(location.search)
const slug = query.get('episode')
const episode = catalog.find((ep) => ep.id === slug && ep.film) ?? catalog[0]
const film = episode.film!
const { duration, chapters } = film

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

function pressed(id: string, on: boolean, label: string, key: string) {
  const button = btn(id)
  button.setAttribute('aria-pressed', String(on))
  button.setAttribute('aria-label', label)
  button.title = label + ' (' + key + ')'
}
let timer = 0
function toast(text: string) {
  const note = get('notice')
  note.textContent = text
  note.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (note.hidden = true), 1900)
}
async function run() {
  stage.dataset.episode = episode.id
  loading.lastChild!.textContent = ' 载入' + episode.name
  document.title = episode.name + ' · 三体图集'
  get('name').textContent = episode.name
  get('english').textContent = episode.english
  get('book').textContent = episode.book
  get('number').textContent = 'EP. ' + two(catalog.indexOf(episode) + 1)
  get('end').textContent = clock(duration)
  seek.max = String(duration)
  for (const c of chapters.slice(1)) {
    const tick = document.createElement('i')
    tick.style.left = (c.start / duration) * 100 + '%'
    get('ticks').append(tick)
  }
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const exhibit = await film.load()
  const sound = new Score(exhibit.compose)
  if (exhibit.explore?.tips) canvas.setAttribute('aria-label', exhibit.explore.tips)
  let width = 1,
    height = 1,
    dirty = true,
    t = clamp(Number(query.get('t')) || 0, 0, duration),
    playing = false,
    rate = 1,
    audio = false
  let stopAt = duration
  let last = performance.now(),
    idleAt = 0
  const explorer = exhibit.explore
    ? createExplorer(exhibit.explore, {
        slug: episode.id,
        time: () => t,
        pause: () => play(false),
        jump,
        cue(start, end) {
          jump(start)
          play(true)
          stopAt = end
        },
        wake,
        toast,
        openPanel,
        dirty: () => {
          dirty = true
        },
      })
    : null
  let preview: Clip | null = null,
    previewTime = 0
  function screen(clip: Clip | null) {
    preview = clip
    stage.classList.toggle('previewing', !!clip)
    btn('preview-back').hidden = !clip
    if (clip) {
      previewTime = clip.start
      btn('preview-back').focus()
    } else panel.querySelector<HTMLButtonElement>('.watch')?.focus()
    last = performance.now()
    resize()
  }
  btn('preview-back').onclick = () => screen(null)
  dialog.oncancel = (e) => {
    if (preview) {
      e.preventDefault()
      screen(null)
    }
  }
  const exporting = createExportPanel(
    episode,
    () => ({ time: t, pose: explorer?.view().pose }),
    toast,
    screen
  )
  const clipButton = btn('export')
  if (previewOnly) {
    clipButton.title = '预览片段'
    clipButton.setAttribute('aria-label', clipButton.title)
    clipButton.querySelector('path')!.setAttribute('d', 'M5 3l13 8-13 8Z')
    clipButton.querySelector('span')!.textContent = '预览'
    btn('preview-back').firstChild!.textContent = '← 返回片段　'
  }
  clipButton.onclick = () => {
    openPanel(previewOnly ? '预览片段' : '导出视频')
    dialog.classList.add('exporting')
    exporting(panel)
  }
  function resize() {
    width = stage.clientWidth
    height = stage.clientHeight
    if (preview) {
      width = Math.min(width, (height * 16) / 9)
      height = (width * 9) / 16
    }
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4400000 / (width * height)))
    )
    renderer.setSize(width, height, false)
    dirty = true
  }
  resize()
  window.addEventListener('resize', resize)
  canvas.addEventListener('webglcontextlost', () => {
    loading.hidden = false
    loading.textContent = '正在恢复画面…'
  })
  canvas.addEventListener('webglcontextrestored', () => {
    dirty = true
    loading.hidden = true
  })
  function wake() {
    stage.classList.remove('idle')
    idleAt = performance.now() + 3150
  }
  stage.addEventListener('pointermove', wake)
  stage.addEventListener('pointerdown', wake)
  stage.addEventListener('wheel', wake, { passive: true })
  stage.addEventListener('focusin', wake)
  function jump(to: number, restore = false) {
    stopAt = duration
    t = clamp(to, 0, duration)
    if (restore) explorer?.movie()
    dirty = true
    wake()
  }
  function play(on: boolean) {
    if (on && t >= duration) jump(0)
    stopAt = duration
    playing = on
    pressed('play', on, on ? '暂停' : '播放', '空格')
    last = performance.now()
    stage.classList.toggle('rolling', on)
    wake()
    dirty = true
  }
  btn('play').onclick = () => play(!playing)
  btn('speed').onclick = () => {
    const rates = [0.5, 1, 1.5, 2]
    rate = rates[(rates.indexOf(rate) + 1) % rates.length]
    btn('speed').textContent = rate + '×'
  }
  seek.oninput = () => jump(seek.valueAsNumber)
  let resume = false
  seek.onpointerdown = () => {
    resume = playing
    play(false)
  }
  seek.onpointerup = () => {
    if (resume && t < duration) play(true)
    resume = false
  }
  seek.onpointercancel = () => {
    resume = false
  }
  seek.onpointermove = (e) => {
    const rect = seek.getBoundingClientRect()
    const u = clamp((e.clientX - rect.left) / rect.width)
    const at = u * duration
    hint.textContent = clock(at) + ' · ' + chapters[chapterAt(chapters, at)].title
    hint.style.left = clamp(u * rect.width, 0, rect.width) + 'px'
    hint.hidden = false
  }
  seek.onpointerleave = () => (hint.hidden = true)
  btn('audio').onclick = async () => {
    audio = !audio
    try {
      await sound.setEnabled(audio)
    } catch {
      audio = false
      toast('设备无法播放音频')
    }
    pressed('audio', audio, audio ? '静音' : '打开声音', 'M')
    dirty = true
  }
  function syncFullscreen() {
    const on = !!document.fullscreenElement
    pressed('fullscreen', on, on ? '退出全屏' : '全屏', 'F')
  }
  document.addEventListener('fullscreenchange', syncFullscreen)
  btn('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (stage.requestFullscreen) await stage.requestFullscreen()
      else stage.classList.toggle('idle')
    } catch {
      toast('当前浏览器不支持全屏')
    }
  }
  if (!document.fullscreenEnabled) btn('fullscreen').hidden = true
  let wasPlaying = false
  const panel = get('panel')
  function openPanel(title: string) {
    dialog.classList.remove('exporting')
    wasPlaying = playing
    play(false)
    get('dialog-title').textContent = title
    panel.replaceChildren()
    dialog.showModal()
    dialog.scrollTop = 0
  }
  dialog.onclose = () => {
    if (preview) screen(null)
    if (wasPlaying) play(true)
    wake()
  }
  dialog.onclick = (e) => {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close()
  }
  btn('close').onclick = () => dialog.close()
  btn('episodes').onclick = () => {
    openPanel('剧集')
    catalog.forEach((ep, i) => {
      const item = document.createElement('button')
      item.innerHTML = `<span>${two(i + 1)}</span>${ep.name}<small>${
        ep === episode ? '本集' : ep.film ? '播放' : '筹备中'
      }</small>`
      item.disabled = !ep.film
      item.setAttribute('aria-current', String(ep === episode))
      item.onclick = () => {
        if (ep === episode) dialog.close()
        else location.search = '?episode=' + encodeURIComponent(ep.id)
      }
      panel.append(item)
    })
  }
  btn('about').onclick = () => {
    openPanel(episode.name + ' · 章节')
    chapters.forEach((c, i) => {
      const item = document.createElement('button')
      item.innerHTML = `<span>${clock(c.start)}</span>${c.title}`
      item.setAttribute('aria-current', String(i === chapterAt(chapters, t)))
      item.onclick = () => {
        jump(c.start, true)
        dialog.close()
      }
      const text = document.createElement('p')
      text.textContent = c.text
      panel.append(item, text)
    })
    const help = document.createElement('p')
    help.className = 'help'
    help.innerHTML =
      exhibit.explore?.help ??
      '点舰船或倒影聚焦，再点舰体查看局部<br>拖动旋转 · 滚轮或双指缩放 · 双击空白复位<br>右键平移 · WASD 飞行 · Q / E 升降 · Shift 加速<br>R 复位 · C 切换模式 · 点舰号可直接选船<br>空格 播放或暂停 · ← → 跳转 5 秒 · H 隐藏界面<br><br>灵感来自刘慈欣《三体》三部曲。独立创作的交互演绎，画面中的距离与时间经过压缩。'
    panel.append(help)
  }
  window.addEventListener('keydown', (e) => {
    if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (e.target === seek && (key.startsWith('arrow') || key === 'home' || key === 'end')) return
    if (
      key === ' ' &&
      e.target instanceof HTMLButtonElement &&
      e.target.matches(':focus-visible') &&
      e.target !== btn('play')
    )
      return
    if (key === ' ') play(!playing)
    else if (key === 'arrowleft' || key === 'arrowright') jump(t + (key === 'arrowleft' ? -5 : 5))
    else if (key === 'home') jump(0, true)
    else if (key === 'r') explorer?.reset()
    else if (key === 'c') explorer?.toggle()
    else if (key === 'h') {
      stage.classList.toggle('idle')
      idleAt = Infinity
    } else if (key === 'm') btn('audio').click()
    else if (key === 'f') btn('fullscreen').click()
    else return
    e.preventDefault()
  })
  document.addEventListener('visibilitychange', () => {
    last = performance.now()
    if (audio) void sound.setEnabled(!document.hidden)
    dirty = true
  })
  let intensity = 0
  function draw(now: number) {
    const delta = Math.max(0, (now - last) / 1000)
    last = now
    if (preview) {
      if (document.hidden) return
      if (previewTime < preview.end) {
        intensity = exhibit.frame(
          previewTime,
          16 / 9,
          { pose: clipPose(preview, previewTime) },
          canvas.height,
          renderer
        )
        renderer.render(exhibit.scene, exhibit.camera)
        get('preview-clock').textContent = clock(previewTime) + ' / ' + clock(preview.end)
        if (audio) sound.update(previewTime, intensity, true)
        previewTime += delta
        return
      }
      screen(null)
    }
    if (playing && !document.hidden) {
      t = Math.min(stopAt, t + delta * rate)
      if (t >= stopAt) play(false)
      if (
        !stage.classList.contains('free') &&
        now > idleAt &&
        !dialog.open &&
        !stage.matches(':has(:focus-visible)')
      )
        stage.classList.add('idle')
      dirty = true
    }
    explorer?.update(delta)
    if (dirty) {
      stage.classList.toggle('seeking', t > 0 && t < duration)
      intensity = exhibit.frame(t, width / height, explorer?.view() ?? {}, canvas.height, renderer)
      renderer.render(exhibit.scene, exhibit.camera)
      explorer?.placeMarkers()
      seek.value = String(t)
      get('now').textContent = clock(t)
      scrub.style.setProperty('--progress', (t / duration) * 100 + '%')
      seek.setAttribute('aria-valuetext', clock(t) + ' ' + chapters[chapterAt(chapters, t)].title)
      dirty = false
    }
    if (audio) sound.update(t, intensity, playing, rate)
  }
  draw(last)
  explorer?.start(query)
  loading.hidden = true
  if (!reduceMotion) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380 })
  renderer.setAnimationLoop(draw)
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return
    renderer.setAnimationLoop(null)
    explorer?.dispose()
    sound.dispose()
    exhibit.dispose()
    renderer.dispose()
  })
}
run().catch((error) => {
  console.error(error)
  loading.hidden = false
  loading.textContent = '场景加载失败，请确认浏览器已启用 WebGL 2，并刷新页面。'
})
