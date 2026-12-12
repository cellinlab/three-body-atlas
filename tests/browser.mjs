// Exercise real WebGL and pointer events, without writing any movies.
import assert from 'node:assert/strict'
import { testSeason } from './season.mjs'
import { testSound } from './sound.mjs'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
let browser
try {
  await server.listen()
  const url = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const faults = []
  const page = await browser.newPage({
    viewport: { width: 1360, height: 800 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(12500)
  page.on('pageerror', (err) => faults.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') faults.push(msg.text())
  })
  const field = (selector) => page.locator(selector)
  const click = (selector) => field(selector).click()
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    )
  const jump = async (t) => {
    await field('#seek').evaluate((node, t) => {
      node.value = t
      node.dispatchEvent(new Event('input'))
    }, t)
    await settle()
  }
  async function frame() {
    await settle()
    return createHash('sha256')
      .update(await page.screenshot({ clip: { x: 320, y: 235, width: 490, height: 300 } }))
      .digest('hex')
  }
  await page.goto(url + '?t=15.36')
  await field('#loading').waitFor({ state: 'hidden' })
  const movie = await frame()
  await click('#explore')
  assert.equal(await frame(), movie, 'taking control must preserve the cinematic camera')
  await page.mouse.move(680, 400)
  await page.mouse.wheel(0, -320)
  await page.waitForTimeout(200)
  assert.notEqual(await frame(), movie, 'wheel must change the rendered image at 15.36s')
  await click('#movie')
  assert.equal(await frame(), movie)
  await jump(0)
  // Visible reflection of a ship near the front of the mirrored formation.
  await page.mouse.click(452, 455)
  await field('#target').waitFor({ state: 'visible' })
  assert.match(await field('#target').textContent(), /级\s*\/\s*\d{4}/)
  const wide = await frame()
  await page.mouse.click(680, 400)
  assert.notEqual(await frame(), wide, 'a second click on a hull should focus a specific detail')
  await click('#reset')
  assert.equal(await frame(), wide)
  await click('#target')
  await field('.go-form input').fill('2000')
  await click('.go-form button')
  assert.match(await field('#target').textContent(), /2000/)
  await click('#next')
  assert.match(await field('#target').textContent(), /0001/)
  await click('#bridge')
  const bridge = await frame()
  await click('#views')
  await click('.save')
  await click('#engine')
  assert.notEqual(await frame(), bridge)
  await click('#views')
  await click('.saved button:first-child')
  assert.equal(await frame(), bridge)
  await page.keyboard.down('w')
  await page.waitForTimeout(220)
  await page.keyboard.up('w')
  assert.notEqual(await frame(), bridge)
  await click('#movie')
  await jump(20)
  await click('#play')
  await page.waitForTimeout(230)
  await page.mouse.move(700, 400)
  await page.mouse.down()
  await page.mouse.move(770, 454, { steps: 3 })
  await page.mouse.up()
  await settle()
  assert.equal(await field('#play').getAttribute('aria-pressed'), 'false')
  assert.equal(await field('#explore').getAttribute('aria-pressed'), 'true')
  await click('#export')
  await click('.from-here')
  await click('[value=orbit]')
  const from = await field('[name=start]').inputValue()
  await click('.watch')
  await settle()
  assert(!(await field('#instruments').isVisible()))
  await click('#preview-back')
  assert.equal(await field('[name=start]').inputValue(), from)
  await click('#close')
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 960],
    [1024, 700],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    await settle()
    const over = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#modes,nav,#tools,#subject,#details,#destinations,footer'))
        .filter((node) => {
          const box = node.getBoundingClientRect()
          return (
            box.left < -1 || box.right > innerWidth + 1 || box.top < 0 || box.bottom > innerHeight + 1
          )
        })
        .map((node) => node.id || node.tagName)
    )
    assert.deepEqual(over, [], width + 'px')
  }
  await page.setViewportSize({ width: 1360, height: 800 })
  await click('#episodes')
  await click('#panel button:nth-child(2)')
  await page.waitForURL('**/?episode=human-computer')
  await field('#loading').waitFor({ state: 'hidden' })
  assert.equal(await field('#name').textContent(), '人列计算机')
  await jump(18.65)
  const closeup = await frame()
  await click('#explore')
  assert.equal(await frame(), closeup)
  assert.match(await field('#inspection').innerText(), /出 1/)
  await click('#movie')
  await jump(0)
  await click('#visit')
  await settle()
  assert.match(await field('#inspection').innerText(), /出 0/)
  for (const name of ['00', '01', '11', '10']) {
    await field('#inspection').getByRole('button', { name, exact: true }).click()
    await settle()
    assert.equal(await field('#inspection [aria-pressed=true]').innerText(), name)
    assert.match(await field('#inspection').innerText(), name === '11' ? /出 1/ : /出 0/)
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await click('#inspection button:nth-of-type(3)')
  await field('#play[aria-pressed=true]').waitFor()
  await field('#play[aria-pressed=false]').waitFor()
  assert.match(await field('#inspection').innerText(), /出 1/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [625, 384],
    [740, 384],
    [844, 390],
    [1360, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await click('#reset')
    await settle()
    const boxes = await page.evaluate(() =>
      ['#inspection', '#destinations', '#tools'].map((selector) => {
        const { left, top, right, bottom } = document.querySelector(selector).getBoundingClientRect()
        return { left, top, right, bottom }
      })
    )
    for (const [i, a] of boxes.entries()) {
      assert(
        a.left >= 0 && a.right <= width && a.top >= 0 && a.bottom <= height,
        'off screen at ' + width
      )
      for (const b of boxes.slice(i + 1))
        assert(
          a.right <= b.left || b.right <= a.left || a.top >= b.bottom || b.top >= a.bottom,
          'overlap at ' + width
        )
    }
  }
  await click('#destinations [data-id="whole"]')
  const whole = await frame()
  await click('#destinations [data-id="field"]')
  assert.notEqual(await frame(), whole)
  await page.mouse.click(680, 400)
  await field('#inspection').waitFor()
  assert.match(await field('#inspection b').innerText(), /第 [1-8] 位/)
  await click('#inspection button:first-of-type')
  await settle()
  assert.match(await field('#inspection').innerText(), /入 [01] [01] → [01]/)
  assert.equal(await field('#markers span').count(), 3)
  const picked = await field('#inspection').getAttribute('data-id')
  const who = await field('#markers span').first().boundingBox()
  await page.mouse.click(who.x + who.width / 2, who.y + who.height + 90)
  await settle()
  assert.equal(await field('#inspection').getAttribute('data-id'), picked)
  await click('#inspection button:nth-of-type(2)')
  await settle()
  assert.notEqual(await field('#inspection').getAttribute('data-id'), picked)
  await click('#inspection button:nth-of-type(3)')
  await settle()
  const values = (await field('#inspection span').innerText()).match(/^(\d+) \+ (\d+) = (\d+)/)
  assert(values && Number(values[1]) + Number(values[2]) === Number(values[3]))
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [625, 384],
    [740, 384],
    [844, 390],
    [1360, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await settle()
    for (const id of ['#inspection', '#destinations', '#tools']) {
      const box = await field(id).boundingBox()
      assert(
        box.x >= 0 && box.x + box.width <= width,
        'gate controls ' + id + ' off screen at ' + width
      )
    }
  }
  await click('#destinations [data-id="rider"]')
  await jump(31)
  const crossing = await frame()
  await jump(38)
  assert.notEqual(await frame(), crossing)
  await jump(31)
  assert.equal(await frame(), crossing, 'absolute time restores the same rider and background')
  await click('#export')
  await click('.from-here')
  await click('.watch')
  await settle()
  assert(!(await field('#instruments').isVisible()))
  await click('#preview-back')
  await click('#close')
  await click('#about')
  await field('#panel')
    .getByRole('button', { name: /芯片里的人/ })
    .click()
  await settle()
  assert.equal(await field('#seek').inputValue(), '56')
  const overhead = await frame()
  await click('#export')
  assert.match(await field('.clip select option:checked').textContent(), /芯片里的人.*00:56.*01:06/)
  await click('#close')
  await jump(64.9)
  assert.notEqual(await frame(), overhead)
  await click('#explore')
  await settle()
  assert.equal(await field('#inspection').getAttribute('data-id'), 'gate:8499565')
  assert.match(await field('#inspection').innerText(), /214 \+ 137 = 351.*入 1 0 → 1/)
  await click('#movie')
  await jump(56)
  assert.equal(await frame(), overhead, 'the overhead shot should survive a seek and a mode switch')
  await testSound(page)

  await click('#episodes')
  await field('#panel')
    .getByRole('button', { name: /三日连珠/ })
    .click()
  await page.waitForURL('**/?episode=syzygy')
  await field('#loading').waitFor({ state: 'hidden' })
  assert.equal(await field('#name').innerText(), '三日连珠')
  await jump(16.8)
  const lifted = await frame()
  await page.mouse.click(680, 400)
  await settle()
  const inspection = field('#inspection')
  assert.equal(await inspection.getAttribute('data-id'), 'witness')
  await inspection.getByRole('button', { name: '远去' }).click()
  await settle()
  assert.equal(await field('#seek').inputValue(), '27')
  await click('#movie')
  await jump(8.9)
  await page.mouse.click(680, 400)
  await settle()
  assert.equal(await inspection.getAttribute('data-id'), 'relic')
  await click('#movie')
  await jump(16.8)
  assert.equal(await frame(), lifted, 'scrubbing should replay the same suspended crowd')
  await click('#visit')
  await settle()
  assert.equal(await field('#seek').inputValue(), '52')
  assert.match(await inspection.innerText(), /三星共线/)
  const front = await frame()
  await inspection.getByRole('button', { name: '侧面' }).click()
  assert.notEqual(await frame(), front)
  await page.mouse.click(680, 369)
  await settle()
  assert.equal(await inspection.getAttribute('data-id'), 'sun1')
  await inspection.getByRole('button', { name: '正面' }).click()
  await inspection.getByRole('button', { name: '错开' }).click()
  await settle()
  assert.equal(await field('#seek').inputValue(), '69')
  assert.match(await inspection.innerText(), /逐渐错开/)
  await inspection.getByRole('button', { name: '重合' }).click()
  assert.equal(await frame(), front)
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [660, 380],
    [844, 390],
    [1360, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await settle()
    const regions = await Promise.all(
      ['#inspection', '#destinations', '#tools'].map((q) => field(q).boundingBox())
    )
    for (const [i, a] of regions.entries()) {
      assert(
        a.x >= 0 && a.y >= 0 && a.x + a.width <= width && a.y + a.height <= height,
        'off screen at ' + width
      )
      for (const b of regions.slice(i + 1))
        assert(
          a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y,
          'overlap at ' + width
        )
    }
  }
  await click('#movie')
  await jump(68)
  await click('#export')
  assert.match(await field('.clip select option:checked').textContent(), /宇宙之眼/)
  await click('.watch')
  await settle()
  assert(await field('#preview-back').isVisible())
  await click('#preview-back')
  await click('#close')
  await testSeason({ page, field, click, settle, frame, jump })
  assert.deepEqual(faults, [])
  console.log('Passed Syzygy tracking, clock reversal, stellar occlusion, controls and film preview.')
  console.log(
    'Passed second-episode navigation, flag controls, responsive layout, individual picking, a moving camera and export preview.'
  )
  console.log(
    'Passed camera takeover, 15.36s zoom, reflection picking, navigation, saved views, export preview and responsive layout in Chrome.'
  )
} finally {
  await browser?.close()
  await server.close()
}
