import { createNavigator, type Pose } from './free'
import { clock } from './time'
import type { Inspection, View } from './types'

type Host = {
  slug: string
  time: () => number
  pause: () => void
  jump: (t: number) => void
  cue: (start: number, end: number) => void
  dirty: () => void
  wake: () => void
  toast: (s: string) => void
  openPanel: (s: string) => void
}
type Bookmark = { t: number; id: string; pose: Pose }
export function createExplorer(world: Inspection, host: Host) {
  const el = (id: string) => document.getElementById(id)!
  const stage = el('stage'),
    canvas = document.querySelector('canvas')!
  const dialog = document.querySelector('dialog')!,
    panel = el('panel')
  const aspect = () => stage.clientWidth / stage.clientHeight
  const ship = (id: string) => id.startsWith('ship:')
  const shipIndex = (id: string) => Number(id.split(':')[1])
  const single = world.points.find((p) => ship(p.id))
  const count = world.count ?? 0
  const tips = world.tips ?? el('tips').textContent
  const info = document.createElement('div')
  info.id = 'inspection'
  const markers = document.createElement('div')
  markers.id = 'markers'
  stage.append(markers)
  function placeMarkers() {
    const entries = free && active ? world.markers?.(active, host.time()) ?? [] : []
    if (entries.length !== markers.children.length)
      markers.replaceChildren(...entries.map(() => document.createElement('span')))
    for (const [i, p] of entries.entries()) {
      const item = markers.children[i] as HTMLElement
      item.style.left = p.x * 100 + '%'
      item.style.top = p.y * 100 + '%'
      item.textContent = p.label
    }
  }
  info.hidden = true
  el('instruments').append(info)
  const entry = world.entry ?? single
  if (world.entry) el('visit').firstChild!.textContent = world.entry.name + ' '
  function readout() {
    const data = free ? world.readout?.(active, host.time()) : null
    info.hidden = !data
    if (!data) return
    if (info.dataset.id !== active || info.children.length !== data.choices.length + 2) {
      info.dataset.id = active
      const title = document.createElement('b'),
        text = document.createElement('span')
      info.replaceChildren(title, text)
      for (const i of data.choices.keys()) {
        const b = document.createElement('button')
        b.onclick = () => {
          // A running timeline can change the action without changing the landmark.
          const option = world.readout?.(active, host.time())?.choices[i]
          if (!option) return
          host.pause()
          if (option.target) go(option.target)
          if (
            option.from !== undefined &&
            !window.matchMedia('(prefers-reduced-motion: reduce)').matches
          )
            host.cue(option.from, option.time)
          else host.jump(option.time)
          readout()
        }
        info.append(b)
      }
    }
    if (info.children[0].textContent !== data.title) info.children[0].textContent = data.title
    if (info.children[1].textContent !== data.detail) info.children[1].textContent = data.detail
    data.choices.forEach((item, i) => {
      const button = info.children[2 + i]
      if (button.textContent !== item.name) button.textContent = item.name
      button.setAttribute('aria-pressed', String(item.active))
    })
  }
  let free = false,
    active = '',
    lastShip = single?.id ?? '',
    at = host.time()
  const nav = createNavigator(canvas, {
    take,
    pick(point) {
      const id = world.pick(point)
      if (id && ship(active) && lastShip === id) {
        const detail = world.detail?.(point, id)
        if (detail) {
          host.pause()
          active = id
          nav.fly(detail, 0.52)
          sync()
          return true
        }
      }
      if (id) go(id)
      return !!id
    },
    reset,
    changed: host.dirty,
    enabled: () => !dialog.open,
  })
  el('modes').hidden = false
  el('visit').hidden = !entry
  function sync() {
    host.wake()
    host.dirty()
    stage.classList.toggle('free', free)
    el('explore').setAttribute('aria-pressed', String(free))
    el('movie').setAttribute('aria-pressed', String(!free))
    el('visit').hidden = free || !entry
    readout()
    el('instruments').hidden = !free
    el('ship').hidden = el('details').hidden = !ship(active)
    el('target').textContent = world.label(active)
    el('tips').textContent = ship(active)
      ? '再点舰体查看局部　·　点舰号换船　·　滚轮缩放　·　右键平移　·　R 复位'
      : tips
    for (const item of el('destinations').children) {
      const id = (item as HTMLElement).dataset.id!
      item.setAttribute('aria-current', String(ship(id) ? ship(active) : id === active))
    }
    for (const part of ['engine', 'bridge'])
      el(part).setAttribute('aria-current', String(active.endsWith(':' + part)))
  }
  function take(detach = false) {
    if (!free) {
      host.pause()
      nav.set(world.cameraPose())
      at = host.time()
      free = true
      active = detach ? '' : world.subject(at)
      if (ship(active)) lastShip = 'ship:' + shipIndex(active)
      sync()
    }
    if (detach && active) {
      active = ''
      sync()
    }
  }
  function movie() {
    free = false
    active = ''
    nav.set(world.cameraPose())
    sync()
  }
  function reset() {
    if (!free) return
    go(active || world.subject(host.time()) || world.points[0].id)
  }
  function go(id: string, immediate = false) {
    take()
    host.pause()
    if (ship(id)) lastShip = 'ship:' + shipIndex(id)
    const requested = world.recall?.(id, host.time()) ?? host.time()
    if (requested !== host.time()) {
      if (world.space?.(requested) !== world.space?.(at)) immediate = true
      host.jump(requested)
      host.toast('已回到 ' + clock(requested) + ' 查看目标')
    }
    at = host.time()
    active = id
    nav.fly(world.focus(id, at, aspect()), immediate ? 0 : 0.86)
    sync()
  }
  for (const { id, name } of world.points) {
    const item = document.createElement('button')
    item.textContent = name
    item.dataset.id = id
    item.onclick = () => go(ship(id) ? lastShip : id)
    el('destinations').append(item)
  }
  el('explore').onclick = () => take()
  el('movie').onclick = () => {
    if (free) movie()
  }
  el('visit').onclick = () => go(world.entry?.id ?? lastShip)
  el('plus').onclick = () => nav.zoom(0.7)
  el('minus').onclick = () => nav.zoom(1 / 0.7)
  el('reset').onclick = reset
  for (const part of ['bridge', 'engine']) el(part).onclick = () => go(lastShip + ':' + part)
  function step(by: number) {
    go('ship:' + ((shipIndex(lastShip) + count + by) % count))
  }
  el('prev').onclick = () => step(-1)
  el('next').onclick = () => step(1)
  el('target').onclick = () => {
    host.pause()
    host.openPanel('定位舰船')
    const form = document.createElement('form')
    form.className = 'go-form'
    const field = document.createElement('input')
    field.type = 'number'
    field.min = '1'
    field.max = String(count)
    field.required = true
    field.inputMode = 'numeric'
    field.setAttribute('aria-label', '舰号')
    field.value = String(shipIndex(lastShip) + 1)
    const submit = document.createElement('button')
    submit.textContent = '前往'
    form.append(field, submit)
    form.onsubmit = (e) => {
      e.preventDefault()
      dialog.close()
      go('ship:' + (field.valueAsNumber - 1))
    }
    const help = document.createElement('p')
    help.textContent = '输入 1 至 ' + count + ' 之间的舰号。若该舰已离开画面，将回到列阵时刻。'
    panel.append(help, form)
    field.select()
  }
  const key = 'atlas.views.2.' + host.slug
  let views: Bookmark[] = []
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved))
      views = saved.filter(
        (x) =>
          Number.isFinite(x?.t) &&
          typeof x?.id === 'string' &&
          [x.pose?.eye, x.pose?.target].every(
            (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)
          ) &&
          Number.isFinite(x.pose?.fov)
      )
  } catch {
    /* Private windows can disable storage. */
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(views))
      return true
    } catch {
      return false
    }
  }
  function list() {
    const save = document.createElement('button')
    save.textContent = '＋ 保存当前机位'
    save.className = 'save'
    const hint = document.createElement('p')
    hint.textContent =
      '保留时间、角度与距离。回到机位后，可从右上角预览并导出视频。机位仅保存在当前浏览器。'
    panel.replaceChildren(hint, save)
    save.onclick = () => {
      views.unshift({ t: host.time(), id: active, pose: nav.pose() })
      dialog.close()
      host.toast(persist() ? '机位已保存' : '浏览器限制存储，仅在本次打开时可用')
    }
    views.forEach(({ t, id, pose }, i) => {
      const row = document.createElement('div'),
        load = document.createElement('button'),
        remove = document.createElement('button')
      row.className = 'saved'
      load.textContent = clock(t) + '　' + world.label(id)
      load.onclick = () => {
        dialog.close()
        host.jump(t)
        at = t
        active = id
        if (ship(id)) lastShip = 'ship:' + shipIndex(id)
        nav.set(pose)
        sync()
      }
      remove.textContent = '删除'
      remove.onclick = () => {
        views.splice(i, 1)
        persist()
        list()
      }
      row.append(load, remove)
      panel.append(row)
    })
  }
  el('views').onclick = () => {
    host.pause()
    host.openPanel('我的机位')
    list()
  }
  function update(dt: number) {
    const moved = nav.update(dt)
    if (moved && free) host.dirty()
    if (!free) return
    const t = host.time()
    if (at !== t && world.space && world.space(at) !== world.space(t)) {
      // No meaningful flight joins a landscape and a microscopic diorama.
      // Reframe without pausing playback or losing free navigation.
      active = world.subject(t)
      nav.set(world.focus(active, t, aspect()))
      sync()
    } else if (at !== t && active) {
      readout()
      const prev = world.position(active, at),
        next = world.position(active, t)
      if (prev && next) nav.shift(next.sub(prev))
      else if (!next) {
        host.toast(
          ship(active) ? '该舰已消失，可倒回时间轴重新查看' : '目标已离开当前场景，可倒回时间轴重新查看'
        )
        active = ''
        sync()
      }
    }
    at = t
  }
  function start(query: URLSearchParams) {
    const id = query.get('focus')
    const number = Number(query.get('ship'))
    if (number >= 1 && number <= count && Number.isInteger(number)) go('ship:' + (number - 1), true)
    else if (
      id &&
      (world.points.some((p) => p.id === id) ||
        (world.readout?.(id, host.time()) && world.position(id, host.time())))
    )
      go(id, true)
    else if (query.get('mode') === 'explore') take()
  }
  return {
    reset,
    movie,
    start,
    update,
    toggle: () => (free ? movie() : take()),
    view: (): View => (free ? { pose: world.closest(nav.pose(), host.time()), focus: active } : {}),
    placeMarkers,
    dispose() {
      nav.dispose()
      info.remove()
      markers.remove()
    },
  }
}
