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
  if (m.type() === 'error' || m.text().includes('Texture key missing')) errors.push(m.text())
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
          const a = r.arcade
          const intercept = a.target?.id === id && item
          if (
            !a.dashCooldown &&
            !a.dashLeft &&
            (intercept ||
              a.counter ||
              (a.pursuit > 0 && map.dist(r.pos, a.warden) < 188 && map.visible(r.pos, a.warden)))
          ) {
            input(['Space'])
            await new Promise(requestAnimationFrame)
            input([])
            continue
          }
          if (a.dashLeft) {
            await new Promise(requestAnimationFrame)
            continue
          }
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
          if (codes.length === 0 && map.sites[id]) codes.push(map.sites[id].x > r.pos.x ? 'KeyD' : 'KeyA')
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
async function playDuel() {
  await page.getByText('Play Lag Spike', { exact: true }).click()
  await page.waitForSelector('.lag')
  marker('Lag Spike')
  await hold(1200)
  await capture('02-duel')
  for (let hit = 0; hit < 3; hit++) {
    await hold(740)
    await page.waitForFunction(
      () => {
        const r = window.world.run
        return r.duel && Math.abs(r.goal - r.pointer) < 5
      },
      null,
      { timeout: 2500 },
    )
    await press('Space')
    assert.equal(await page.evaluate(() => window.world.run.duel?.hits ?? 3), hit + 1)
  }
  marker('Won Lag Spike')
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
      await hold(1100)
      marker(await text())
      await capture('01-bedroom')
    }
    await press('Space')
    await page.waitForFunction(() => window.world.run.arcade.tags === 1, null, { timeout: 1000 })
    marker('First snatch')
    if (i === 0) {
      await hold(420)
      await capture('01-snatch')
      await hold(800)
      await press('Tab')
      assert.match(await text(), /Your backpack/)
      marker(await text())
      await hold(3900)
      await press('Tab')
      if (!demo) {
        await press('Escape')
        assert.match(await text(), /Paused/)
        await click('music')
        assert.match(await text(), /Music: Off/)
        await click('music')
        await click('back')
      }
    }
    if (i !== 0) {
      await press('f')
      await page.waitForFunction(() => window.world.run.arcade.payback.has('Prankster'), null, {
        timeout: 1200,
      })
      await go('bag')
      await press('e')
      assert.ok(await page.evaluate(() => window.world.run.extras.has('Power bank')))
    } else if (demo) {
      // Step back into Room 404 to bait a throw, then try to send it back.
      await page.keyboard.down('w')
      await page.waitForTimeout(780)
      await page.keyboard.up('w')
      await page
        .waitForFunction(() => window.world.run.arcade.incoming, null, { timeout: 2200 })
        .catch(() => {})
      if (await page.evaluate(() => window.world.run.arcade.incoming)) {
        marker('Pillow incoming')
        await page.screenshot({ path: `${out}/pillow.jpg`, quality: 94 })
        if (
          await page
            .waitForFunction(() => !!window.world.run.arcade.counter, null, { timeout: 2300 })
            .catch(() => null)
        ) {
          await press('Space')
          await hold(490)
          marker(await page.evaluate(() => ({ counters: window.world.run.arcade.parries })))
          await capture('counter')
          await hold(800)
        }
      }
    }
    for (let k = 0; k < 12; k++) {
      const [item, goal] = await page.evaluate(
        () => [...window.world.run.items].find(([, v]) => v !== 'you') ?? [],
      )
      if (!goal) break
      marker(`Following ${goal} for ${item}`)
      if (!(await go(goal, item))) {
        marker(await text())
        if (goal === 'Athlete') {
          await hold(360)
          await capture('03-chase')
          await hold(1300)
        }
        continue
      }
      marker(`Reaching ${goal} for ${item}`)
      await press('e')
      if (await page.locator('.dialog').count()) {
        if (i === 0 && goal === 'Gamer') await capture('02-trade')
        if ((demo || i === 1) && goal === 'Athlete') await capture('03-chase')
        await hold(goal === 'Gamer' ? 3800 : 2450)
        if (i === 0 && goal === 'Gamer') await playDuel()
        else await press('Enter')
      }
      marker(await text())
      if (demo && goal === 'Gamer') {
        await hold(540)
        marker(await page.evaluate(() => `Pillow at ${window.world.run.arcade.aimName}`))
        await press('f')
        await hold(520)
        await capture('payback')
      }
      await hold(1600)
      if (demo && goal === 'Gamer') {
        await press('Tab')
        marker(await text())
        await hold(3800)
        await press('Tab')
      }
    }
    if (i === 0) {
      await go('board')
      marker('Common room')
      await hold(1200)
      await capture('04-common-room')
      await hold(900)
      if (demo && Date.now() - start < 55000) {
        await go('basin')
        await press('e')
        marker(await text())
        await hold(1700)
        await go('bell')
        await press('e')
        marker(await text())
        await hold(1900)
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
      await hold(4900)
      await click('menu')
      await hold(800)
      await click('modes')
      marker('Modes')
      await hold(5600)
      await press('Escape')
      if (Date.now() - start < 63500) {
        await click('help')
        await hold(6100)
        await press('Escape')
      }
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
