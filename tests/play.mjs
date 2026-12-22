// Run against `npm run dev` with a local Chrome installation. No gameplay state is written.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const out = process.env.CAPTURES || 'test-output'
await mkdir(out, { recursive: true })
const demo = process.argv.includes('--record')
const browser = await chromium.launch({ channel: 'chrome' })
const viewport = demo ? { width: 1440, height: 810 } : { width: 1440, height: 900 }
const page = await browser.newPage({
  viewport,
  recordVideo: demo ? { dir: out, size: viewport } : undefined,
})
const start = Date.now()
const marker = (label) => {
  if (demo) console.log(((Date.now() - start) / 1000).toFixed(2), label)
}
const hold = async (ms) => {
  if (demo) await page.waitForTimeout(ms)
}
if (demo) {
  // Copy the browser's actual Web Audio mix into a narration-ready audio track.
  await page.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        const destination = this.createMediaStreamDestination()
        const recorder = new MediaRecorder(destination.stream)
        const audio = []
        recorder.ondataavailable = async (e) => audio.push(new Uint8Array(await e.data.arrayBuffer()))
        window.endAudio = async () => {
          recorder.stop()
          return new Promise((resolve) => {
            recorder.onstop = () => setTimeout(() => resolve(audio.flatMap((a) => Array.from(a))), 100)
          })
        }
        const gain = this.createGain.bind(this)
        this.createGain = () => {
          const node = gain()
          node.connect(destination)
          return node
        }
        recorder.start(1000)
      }
    }
  })
  page.on('response', async (response) => {
    if (!response.url().endsWith('/api/director')) return
    const { index, provider, line } = await response.json()
    const state = response.request().postDataJSON()
    marker({ provider, action: state.options[index], line })
  })
}
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const press = (key) => page.keyboard.press(key)
const capture = async (name) => {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations === 1)
        .map((a) => a.finished.catch(() => {})),
    ),
  )
  await page.screenshot({ path: `${out}/${name}.jpg`, quality: 93 })
}
const text = () => page.locator('body').innerText()
const click = (id) => page.locator(`[data-action="${id}"]:not(.close)`).click({ timeout: 5000 })
async function go(id, item) {
  return page.evaluate(
    async ([id, item, demo]) => {
      const map = await import('/src/map.ts')
      const r = window.world.run
      const held = new Set()
      const input = (codes) => {
        for (const code of held)
          if (!codes.includes(code)) {
            window.dispatchEvent(new KeyboardEvent('keyup', { code }))
            held.delete(code)
          }
        for (const code of codes)
          if (!held.has(code)) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code }))
            held.add(code)
          }
      }
      const end = performance.now() + 16000
      try {
        while (performance.now() < end) {
          if (item && r.items.get(item) !== id) return false
          if (r.nearest === id) return true
          const target = map.sites[id]?.approach ?? r.actor(id).pos
          const next = map.route(r.pos, target).find((p) => map.dist(p, r.pos) > 6) ?? target
          const dx = next.x - r.pos.x,
            dy = next.y - r.pos.y
          const threshold = 3
          const codes = []
          if (Math.hypot(dx, dy) > 55 && (!demo || id === 'Athlete' || id === 'exit'))
            codes.push('ShiftLeft')
          if (Math.abs(dx) > threshold) codes.push(dx > 0 ? 'KeyD' : 'KeyA')
          if (Math.abs(dy) > threshold) codes.push(dy > 0 ? 'KeyS' : 'KeyW')
          if (codes.length === 0 && map.sites[id])
            codes.push(map.sites[id].x > r.pos.x ? 'KeyD' : 'KeyA')
          input(codes)
          await new Promise(requestAnimationFrame)
        }
        throw Error(`Could not reach ${id} from ${JSON.stringify(r.pos)}; closest ${r.nearest}`)
      } finally {
        input([])
      }
    },
    [id, item, demo],
  )
}
try {
  await page.goto('http://127.0.0.1:5173')
  await page.getByText('Play', { exact: true }).waitFor({ timeout: 8000 })
  await page.evaluate(() => document.fonts.ready)
  await capture('thumbnail')
  marker('Title screen')
  await hold(4400)
  for (let i = 0; i < 3; i++) {
    marker('Play')
    if (i === 0) await click('play')
    else {
      await click('modes')
      await click('mode' + i)
    }
    if (!demo) await press('Enter')
    await page.waitForSelector('.hud')
    if (i === 0) {
      await page.waitForFunction(() => !window.world.run.pending, null, { timeout: 8500 })
      marker(await text())
      await capture('01-bedroom')
      await hold(2700)
      await press('Tab')
      assert.match(await text(), /Your backpack/)
      marker(await text())
      await hold(3350)
      await press('Tab')
      if (!demo) {
        await press('Escape')
        assert.match(await text(), /Paused/)
        await click('back')
      }
    }
    await go('bag')
    await hold(700)
    marker('Search backpack')
    await press('e')
    assert.ok(await page.evaluate(() => window.world.run.extras.has('Power bank')))
    await hold(1850)
    for (let k = 0; k < 12; k++) {
      const [item, goal] = await page.evaluate(
        () => [...window.world.run.items].find(([, v]) => v !== 'you') ?? [],
      )
      if (!goal) break
      if (!(await go(goal, item))) continue
      marker(`Reaching ${goal} for ${item}`)
      await press('e')
      if (await page.locator('.dialog').count()) {
        if (i === 0 && goal === 'Gamer') await capture('02-trade')
        if ((demo || i === 1) && goal === 'Athlete') await capture('03-chase')
        await hold(goal === 'Gamer' ? 3800 : 2450)
        await press('Enter')
      }
      marker(await text())
      await hold(1600)
      if (demo && goal === 'Athlete') {
        await press('Tab')
        marker(await text())
        await hold(3050)
        await press('Tab')
      }
    }
    if (i === 0) {
      await go('board')
      marker('Common room')
      await hold(1200)
      await capture('04-common-room')
      await hold(900)
      if (demo && Date.now() - start < 48000) {
        await go('basin')
        await press('e')
        marker('Found lost keys')
        await hold(1200)
        await go('warden')
        await press('e')
        marker('Returned keys')
        await hold(1400)
      }
    }
    await go('exit')
    marker('Exit')
    await hold(550)
    await press('e')
    await page.getByText('Made it to class!').waitFor({ timeout: 3000 })
    console.log(await text())
    if (i === 0) await capture('05-victory')
    assert.ok(
      await page.evaluate(
        () => Number(localStorage.getItem(window.world.run.scoreKey)) >= window.world.run.score,
      ),
    )
    if (i === 2) {
      await click('restart')
      await press('Enter')
      assert.ok(await page.evaluate(() => window.world.run.count === 0 && window.world.run.time > 298))
      await press('Escape')
    }
    if (demo) {
      await hold(4800)
      await click('menu')
      await hold(800)
      await click('modes')
      marker('Modes')
      await hold(5200)
      await press('Escape')
      await hold(2400)
      await writeFile(`${out}/mix.webm`, Buffer.from(await page.evaluate(() => window.endAudio())))
      marker('End')
      assert.deepEqual(errors, [])
      break
    }
    await click('menu')
  }
  if (!demo) {
    await page.reload()
    await page.waitForSelector('.best')
    assert.ok(Number(await page.locator('.best strong').textContent()) > 0)
    assert.deepEqual(errors, [])
    console.log('Chrome: three wins, pause, restart and stored scores verified.')
  }
} catch (e) {
  await capture('failure')
  console.error(await text(), errors)
  throw e
} finally {
  if (demo) {
    const video = page.video()
    await page.close()
    await video.saveAs(`${out}/gameplay.webm`)
  }
  await browser.close()
}
