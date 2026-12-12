import assert from 'node:assert/strict'

// Chrome decodes the actual assets. Measure the clock and spatial mix without
// relying on a particular host speaker, output volume or video frame rate.
export async function testSound(page) {
  const rows = await page.evaluate(async () => {
    const { compose } = await import('/src/episodes/human-computer/music.ts')
    const ctx = new OfflineAudioContext(2, 48000 * 5, 48000)
    const camera = { position: { x: 0, y: 15, z: -8 }, matrixWorld: { elements: [1, 0, 0] } }
    const band = await compose(ctx, camera)
    band.master.value = 0.82
    // Two near perspectives, distant listener, half speed, and a paused tail.
    for (let i = 0; i < 120; i++) {
      const second = Math.floor(i / 24)
      const local = i / 24 - second
      camera.position.x = [-8, 0, 500, 0, 0][second]
      const rate = second === 3 ? 0.5 : 1
      band.mix(8.65 + local * rate, 0, second !== 4, i / 24, rate)
    }
    const buf = await ctx.startRendering()
    return Array.from({ length: 5 }, (_, sec) => {
      const start = sec * 48000
      const channels = [0, 1].map((c) => buf.getChannelData(c).subarray(start, start + 48000))
      const energy = channels.map((a) =>
        Math.sqrt(a.slice(17000, 24000).reduce((s, x) => s + x * x, 0) / 7000)
      )
      const onset = Math.min(
        ...channels
          .map((a) => a.findIndex((v, i) => i > 9600 && Math.abs(v) > 0.17) / 48000)
          .filter((x) => x > 0)
      )
      return { onset, energy }
    })
  })
  for (const hit of rows.slice(0, 2)) {
    assert(
      hit.onset > 0.346 && hit.onset < 0.407,
      'the strike should reach a close listener after contact'
    )
  }
  assert(rows[0].energy[1] > rows[0].energy[0], 'the drum is to the right')
  assert(rows[1].energy[0] > rows[1].energy[1], 'the drum is to the left')
  assert(Math.max(...rows[2].energy) < Math.max(...rows[0].energy) * 0.35, 'distant drum should recede')
  assert(rows[3].onset > 0.69 && rows[3].onset < 0.82, 'slow playback must reschedule the audio')
  assert(Math.max(...rows[4].energy) < 0.00001, 'pause must release the running audio layers')
  await page.locator('#audio').click()
  await page.locator('#audio[aria-pressed=true]').waitFor()
  await page.locator('#play').click()
  await page.locator('#play[aria-pressed=true]').waitFor()
  await page.locator('#play').click()
  await page.locator('#audio').click()
  await page.locator('#audio[aria-pressed=false]').waitFor()
  console.log(
    'Passed sample decoding, play/pause, seek, rate, distance and stereo perspective in Chrome.'
  )
}
