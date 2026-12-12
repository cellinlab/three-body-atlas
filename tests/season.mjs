import assert from 'node:assert/strict'

// Use the same navigation that a visitor gets. The middle of the canvas excludes the controls.
export async function testSeason({ page, field, click, settle, frame, jump }) {
  const episodes = [
    ['universe-647', '647 号小宇宙', 61, 'fish'],
    ['fourth-dimension', '四维碎块', 38.5, 'receiver'],
    ['flatland', '太阳系二维化', 26, 'earth'],
    ['sophon', '智子展开', 22, 'eye'],
    ['bunker', '掩体世界', 30, 'axis'],
    ['canal', '古筝行动', 36, 'stack'],
    ['blue', '一千八百九十万年', 54, 'stone'],
  ]
  const checkLayout = async (slug) => {
    const problem = await page.evaluate(() => {
      const rects = ['#inspection', '#destinations', '#tools'].map((id) =>
        document.querySelector(id).getBoundingClientRect()
      )
      for (const [i, a] of rects.entries()) {
        if (
          !a.width ||
          a.left < -0.5 ||
          a.top < 0 ||
          a.right > innerWidth + 0.5 ||
          a.bottom > innerHeight + 0.5
        )
          return 'offscreen region ' + i
        for (const b of rects.slice(i + 1))
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            return 'overlap region ' + i
      }
      return null
    })
    assert(!problem, slug + ' ' + page.viewportSize().width + ': ' + problem)
  }
  const active = () => field('#inspection').getAttribute('data-id')
  for (const [slug, name, t, id] of episodes) {
    await click('#episodes')
    await field('#panel')
      .getByRole('button', { name: new RegExp(name) })
      .click()
    await page.waitForURL('**/?episode=' + slug)
    await field('#loading').waitFor({ state: 'hidden' })
    assert.equal(await field('#name').textContent(), name)
    await jump(t)
    const original = await frame()
    await click('#explore')
    assert.equal(await frame(), original, name + ' handover')
    await click('#plus')
    assert.notEqual(await frame(), original, name + ' zoom')
    await click('#movie')
    await jump(4)
    await jump(t)
    assert.equal(await frame(), original, name + ' rewind')
    await click('#export')
    await click('.watch')
    await settle()
    assert(await field('#preview-back').isVisible())
    await click('#preview-back')
    await click('#close')
    await jump(t)
    await click('#explore')
    await click('#destinations [data-id="' + id + '"]')
    await settle()
    assert.equal(await active(), id)
    if (slug === 'universe-647' || slug === 'blue') {
      await jump(2)
      assert.equal(await active(), slug === 'blue' ? 'globe' : 'house')
      await jump(t)
      assert.equal(await active(), id)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    const sites = field('#destinations button')
    assert.equal(await sites.count(), 5)
    for (const site of await sites.all()) {
      await site.click()
      await settle()
      assert.equal(await active(), await site.getAttribute('data-id'))
      await checkLayout(slug)
    }
    for (const [width, height] of [
      [320, 640],
      [660, 380],
      [1360, 800],
    ]) {
      await page.setViewportSize({ width, height })
      await settle()
      await checkLayout(slug)
    }
    await click('#movie')
    console.log('Passed camera, seek, export preview and landmark layouts for ' + name)
  }
}
