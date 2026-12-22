import Phaser from 'phaser'
import { floor, person, icon, icons, svg } from './art'
import { W, H, clear, dist, route, sites, zone, type Point, type Site } from './map'
import { Run, isActor, type Actor } from './run'
import type { Pillow, Toss } from './arcade'

export const keys = new Set<string>()
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => keys.clear())
window.addEventListener('keydown', (e) => keys.add(e.code))
const pillowArt = svg(
  94,
  76,
  `<path fill="#e4d2c7" d="M12 14Q0 0 25 10Q52 3 72 11Q97 0 83 22Q90 43 81 55Q96 76 68 64Q40 71 22 64Q-1 75 10 54Q3 35 12 14Z"/>
<path fill="#fffae7" d="M13 22Q29 4 68 14L85 9L79 23Q84 53 64 56Q28 68 11 45Z" stroke="none"/>
<path d="M15 16L25 24M75 14L68 23M70 52L78 58M17 57L23 50" stroke="#bd937e" fill="none"/>`,
)
export class World extends Phaser.Scene {
  run?: Run
  activePlay = false
  onFrame = (_run: Run) => {}
  onReady = () => {}
  actors: Phaser.GameObjects.Image[] = []
  shadows: Phaser.GameObjects.Ellipse[] = []
  tags: Phaser.GameObjects.Text[] = []
  sparks = new Map<Site, Phaser.GameObjects.Text>()
  drops = new Map<string, Phaser.GameObjects.Image>()
  arrow!: Phaser.GameObjects.Triangle
  lastStep = 0
  lastTrail = 0
  field!: Phaser.GameObjects.Graphics
  missiles = new Map<Pillow | Toss, Phaser.GameObjects.Image>()
  destination?: { path: Point[]; id?: Actor | Site; refresh: number }
  pointTo(x: number, y: number) {
    const r = this.run
    if (!r || !this.activePlay || r.duel || r.dialogue) return
    const click = this.cameras.main.getWorldPoint(x, y)
    const actor = r.npcs.find(
      (n) => Math.abs(n.pos.x - click.x) < 55 && click.y >= n.pos.y - 143 && click.y <= n.pos.y + 18,
    )
    const spot = (Object.keys(sites) as Site[]).find((id) => {
      const pos = id === 'warden' ? r.arcade.warden : sites[id]
      return Math.hypot(pos.x - click.x, pos.y - 36 - click.y) < 74
    })
    const end = actor?.pos ?? (spot ? sites[spot].approach : click)
    this.destination = undefined
    if (!clear(end.x, end.y)) return
    const path = route(r.pos, { x: end.x, y: end.y })
    if (path.length) this.destination = { path, id: actor?.id ?? spot, refresh: 0.2 }
  }
  private motion(r: Run, dt: number) {
    const dir = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const x = dir('ArrowRight', 'KeyD') - dir('ArrowLeft', 'KeyA')
    const y = dir('ArrowDown', 'KeyS') - dir('ArrowUp', 'KeyW')
    if (x || y) this.destination = undefined
    const dest = this.destination
    if (dest && !r.arcade.dashLeft) {
      const id = dest.id
      if (id && isActor(id)) {
        const n = r.actor(id)
        if (r.arcade.target === n && !r.arcade.dashCooldown) {
          this.destination = undefined
          r.arcade.steer(0, 0, false, dt)
          return
        }
        if ((dest.refresh -= dt) <= 0) {
          dest.path = route(r.pos, { ...n.pos })
          dest.refresh = 0.2
        }
      }
      if (id && r.nearest === id) {
        this.destination = undefined
        r.arcade.steer(0, 0, false, dt)
        r.interact()
        return
      }
      while (dest.path.length && dist(r.pos, dest.path[0]) < 0.1) dest.path.shift()
      const next = dest.path[0]
      if (next) {
        const before = { ...r.pos }
        const speed = r.arcade.slowed > 0 ? 155 : 435
        r.arcade.steer(next.x - r.pos.x, next.y - r.pos.y, true, Math.min(dt, dist(r.pos, next) / speed))
        if (dist(before, r.pos) < 0.001) this.destination = undefined
        return
      }
      this.destination = undefined
    }
    r.arcade.steer(x, y, keys.has('ShiftLeft') || keys.has('ShiftRight'), dt)
  }
  private effects = new Set<Phaser.GameObjects.GameObject>()
  resetEffects() {
    this.effects.forEach((o) => o.destroy())
    this.effects.clear()
  }
  callout(at: Point, words: string, color: string) {
    const label = this.add
      .text(Phaser.Math.Clamp(at.x, 160, W - 160), at.y - 100, words, {
        fontFamily: 'Lilita One,Arial',
        fontSize: '36px',
        color,
        stroke: '#392031',
        strokeThickness: 9,
      })
      .setOrigin(0.5)
      .setDepth(2700)
      .setAngle(-7)
    this.effects.add(label)
    this.tweens.add({
      targets: label,
      y: at.y - 228,
      scale: 1.13,
      duration: 800,
      ease: 'Cubic.Out',
      onComplete: () => {
        this.tweens.add({
          targets: label,
          alpha: 0,
          duration: 320,
          onComplete: () => {
            this.effects.delete(label)
            label.destroy()
          },
        })
      },
    })
  }
  preload() {
    const load = (key: string, body: string) =>
      this.load.image(key, 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(body))))
    load('floor', floor())
    load('pillow', pillowArt)
    for (const id in icons) load(id, icon(id))
    for (let i = 0; i < 6; i++) {
      load('person' + i, person(i))
      for (const step of [-1, 1]) {
        load(`walk-${i}-${step}`, person(i, step))
        load(`back-${i}-${step}`, person(i, step, true))
      }
    }
  }
  create() {
    this.add.image(0, 0, 'floor').setOrigin(0).setDisplaySize(W, H)
    this.field = this.add.graphics().setDepth(1)
    const cam = this.cameras.main
    cam.setBounds(0, 0, W, H)
    const resize = () =>
      cam.setZoom(Math.max(innerWidth / 1510, innerHeight / 980, innerWidth / W, innerHeight / H))
    resize()
    this.scale.on('resize', resize)
    const viewport = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height && (this.scale.width !== width || this.scale.height !== height))
        this.scale.setParentSize(width, height)
    })
    viewport.observe(this.game.canvas.parentElement!)
    this.events.once('shutdown', () => viewport.disconnect())
    for (let i = 0; i < 6; i++) {
      this.shadows.push(this.add.ellipse(0, 0, 78, 24, 0x502621, 0.29))
      this.actors.push(this.add.image(0, 0, 'person' + i).setOrigin(0.5, 0.96))
      this.tags.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'Nunito,Arial',
            fontStyle: 'bold',
            fontSize: '21px',
            color: '#fff7d8',
            backgroundColor: '#3a2632',
            padding: { x: 9, y: 4 },
          })
          .setOrigin(0.5, 1)
          .setDepth(2001),
      )
    }
    this.arrow = this.add
      .triangle(0, 0, 0, 0, 30, 0, 15, 16, 0xffd244)
      .setStrokeStyle(4, 0x432025)
      .setDepth(2100)
    for (const [id, s] of Object.entries(sites))
      this.sparks.set(
        id as Site,
        this.add
          .text(s.x, s.y - 48, '✦', {
            fontFamily: 'Arial',
            fontSize: '42px',
            color: '#fff28c',
            stroke: '#703e24',
            strokeThickness: 6,
          })
          .setOrigin(0.5)
          .setDepth(1700),
      )
    for (const id in icons) this.drops.set(id, this.add.image(0, 0, id).setScale(0.8).setDepth(1699))
    for (let i = 0; i < 36; i++) {
      const mote = this.add.circle(
        (i % 3) * 800 + 306 + ((i * 79) % 330),
        174 + ((i * 97) % 334),
        1 + (i % 3),
        0xfff9c7,
        0.75,
      )
      this.tweens.add({
        targets: mote,
        alpha: 0.06,
        y: mote.y - 18,
        x: mote.x + 8,
        yoyo: true,
        repeat: -1,
        duration: 900 + ((i * 139) % 1350),
      })
    }
    this.onReady()
  }
  celebrate(pos: Point) {
    for (let i = 0; i < 9; i++) {
      const angle = (2 * Math.PI * i) / 9
      const spark = this.add
        .star(pos.x, pos.y - 66, 4, 4, 11, 0xffde65)
        .setStrokeStyle(2, 0xb66527)
        .setDepth(2500)
      this.tweens.add({
        targets: spark,
        x: pos.x + Math.cos(angle) * 93,
        y: pos.y - 82 + Math.sin(angle) * 86,
        alpha: 0,
        scale: 0.45,
        duration: 510,
        ease: 'Cubic.Out',
        onComplete: () => spark.destroy(),
      })
    }
  }
  actor(i: number, at: Point, t: number) {
    const a = this.actors[i],
      dx = at.x - a.x,
      dy = at.y - a.y
    const delta = Math.hypot(dx, dy),
      walking = delta > 0.1 && delta < 90
    const phase = Math.sin(t / (i === 0 ? 48 : 77))
    const key = walking ? `${dy < -0.15 ? 'back' : 'walk'}-${i}-${phase > 0 ? 1 : -1}` : `person${i}`
    if (a.texture.key !== key) a.setTexture(key)
    if (i === 0 && dx !== 0 && walking) a.setFlipX(dx < 0)
    this.shadows[i].setPosition(at.x, at.y)
    a.setPosition(at.x, at.y)
      .setScale(0.76, 0.76 + (walking ? 0.035 * Math.abs(phase) : 0.01 * Math.sin(t / 330 + i)))
      .setAngle(walking ? phase * 4 : 0)
      .setDepth(at.y)
  }
  drawAction(r: Run, t: number) {
    const a = r.arcade,
      g = this.field.clear()
    const hero = this.actors[0]
    const end = this.destination?.path.at(-1)
    if (end) {
      g.lineStyle(8, 0x35202a).strokeEllipse(end.x, end.y, 48, 21)
      g.lineStyle(4, 0xffdf4f).strokeEllipse(end.x, end.y, 48, 21)
    }
    hero.setAlpha(a.invulnerable > 0 && Math.sin(t / 49) > 0 ? 0.52 : 1)
    if (a.dashLeft > 0) {
      hero.setAngle(a.sliding.x * 26).setScale(0.9, 0.61)
      if (t - this.lastTrail > 20) {
        this.lastTrail = t
        const ghost = this.add
          .image(hero.x, hero.y, hero.texture.key)
          .setOrigin(0.5, 0.96)
          .setAngle(hero.angle)
          .setScale(0.9, 0.64)
          .setAlpha(0.5)
          .setFlipX(hero.flipX)
          .setDepth(hero.depth - 1)
        this.tweens.add({ targets: ghost, alpha: 0, duration: 175, onComplete: () => ghost.destroy() })
      }
      for (const i of [-1, 0, 1]) {
        g.lineStyle(7, 0xfff5ae, 0.92).lineBetween(
          r.pos.x + i * 21,
          r.pos.y - 42 + i * 19,
          r.pos.x - 120 * a.sliding.x + i * 28,
          r.pos.y - 42 - 120 * a.sliding.y + i * 22,
        )
      }
    }
    const target = a.target
    for (const n of r.npcs) {
      if (!r.isRunner(n)) continue
      const locked = target === n && !a.dashCooldown
      const w = locked ? 130 + Math.sin(t / 99) * 9 : 98
      g.fillStyle(0xff5733, 0.21).fillEllipse(n.pos.x, n.pos.y, w, 40)
      g.lineStyle(6, 0x6a292a).strokeEllipse(n.pos.x, n.pos.y, w, 40)
      g.lineStyle(3, locked ? 0xfffb8b : 0xff623c).strokeEllipse(n.pos.x, n.pos.y, w, 40)
      if (locked) {
        for (let i = 0; i < 6; i++) {
          const f = ((i + t / 220) % 6) / 6
          g.fillStyle(0xfffaad, 0.95).fillCircle(
            r.pos.x + (n.pos.x - r.pos.x) * f,
            r.pos.y + (n.pos.y - r.pos.y) * f,
            5,
          )
        }
      }
    }
    const w = a.warden
    if (a.pursuit > 0) {
      const size = 150 + Math.sin(t / 80) * 16
      g.fillStyle(0xee4730, 0.23).fillEllipse(w.x, w.y, size, 76)
      g.lineStyle(4, 0xcc372c, 0.95).strokeEllipse(w.x, w.y, size, 76)
    }
    const warden = this.tags[5].setText(a.pursuit ? 'NO RUNNING!' : 'Warden')
    const bg = a.pursuit ? '#bf3927' : '#3a2632'
    if (warden.style.backgroundColor !== bg) warden.setBackgroundColor(bg)
    this.placeTag(5, w, r.pos)
    if (a.thrower) {
      const n = a.thrower
      g.lineStyle(6, 0xe75433, 0.62).lineBetween(n.pos.x, n.pos.y, r.pos.x, r.pos.y)
      g.lineStyle(5, 0xd93322, 0.88).strokeEllipse(
        r.pos.x,
        r.pos.y,
        90 + 130 * a.throwTime,
        44 + 64 * a.throwTime,
      )
      g.fillStyle(0xf44324).fillTriangle(
        n.pos.x - 10,
        n.pos.y - 210,
        n.pos.x + 10,
        n.pos.y - 210,
        n.pos.x,
        n.pos.y - 178,
      )
      g.fillCircle(n.pos.x, n.pos.y - 173, 5)
    }
    const airborne = [...a.pillows, ...a.tosses]
    for (const [p, obj] of this.missiles)
      if (!airborne.includes(p)) {
        obj.destroy()
        this.missiles.delete(p)
      }
    for (const p of airborne) {
      let obj = this.missiles.get(p)
      if (!obj) {
        obj = this.add.image(0, 0, 'pillow').setDepth(2200)
        this.missiles.set(p, obj)
      }
      const friendly = 'target' in p || p.reflected
      obj
        .setPosition(p.pos.x, p.pos.y - 63)
        .setRotation(t / 113)
        .setScale(friendly ? 1 : 0.83)
      for (const i of [-1, 0, 1])
        g.lineStyle(6, friendly ? 0x68f8e6 : 0xff7256, 0.9).lineBetween(
          p.pos.x - i * p.dir.y * 18,
          p.pos.y - 63 + i * p.dir.x * 18,
          p.pos.x - i * p.dir.y * 18 - p.dir.x * (100 - 25 * Math.abs(i)),
          p.pos.y - 63 + i * p.dir.x * 18 - p.dir.y * (100 - 25 * Math.abs(i)),
        )
      g.fillStyle(0x492227, 0.3).fillEllipse(p.pos.x, p.pos.y, 65, 19)
    }
  }
  private placeTag(i: number, at: Point, player: Point) {
    const tag = this.tags[i]
    let x = Phaser.Math.Clamp(at.x, tag.width / 2, W - tag.width / 2)
    const y = at.y - 133
    if (Math.abs(x - player.x) < tag.width / 2 + 45 && y > player.y - 138 && y < player.y + tag.height) {
      x = player.x + (player.x > W / 2 ? -1 : 1) * (tag.width / 2 + 55)
    }
    tag.setPosition(x, y)
  }
  update(t: number, ms: number) {
    const r = this.run
    if (!r) return
    const pos = r.pos
    if (this.activePlay && r.status === 'playing' && !r.dialogue) {
      const z = zone(pos),
        sec = Math.ceil(r.time)
      const before = { ...pos }
      if (!r.duel) this.motion(r, Math.min(ms, 60) / 1000)
      r.tick(Math.min(ms, 250) / 1000)
      if (zone(pos) !== z) r.onCue('door')
      if (Math.ceil(r.time) < sec && sec <= 31) r.onCue('tick')
      if (t - this.lastStep > 255 && (pos.x !== before.x || pos.y !== before.y)) {
        r.onCue('step')
        this.lastStep = t
      }
    }
    this.cameras.main.centerOn(pos.x, pos.y - 35)
    this.actor(0, pos, t)
    this.actor(5, r.arcade.warden, t)
    this.arrow.setPosition(pos.x, pos.y - 151 + 4 * Math.sin(t / 150))
    r.npcs.forEach((n, i) => {
      this.actor(i + 1, n.pos, t)
      if (n.stunned > 0) {
        this.actors[i + 1].setAngle(8 * Math.sin(t / 90)).setScale(0.85, 0.68)
      }
      const tag = this.tags[i + 1].setText(n.reactionTime > 0 ? n.reaction : n.id)
      const bg = r.isRunner(n) || r.arcade.hunter === n ? '#9b3725' : '#3a2632'
      if (tag.style.backgroundColor !== bg) tag.setBackgroundColor(bg)
      this.placeTag(i + 1, n.pos, pos)
    })
    for (const [site, s] of this.sparks) {
      const done = site !== 'warden' && site !== 'exit' && site !== 'bell' && r.searched.has(site)
      s.setVisible(!done && site !== 'warden')
        .setScale(0.86 + 0.17 * Math.sin(t / 245 + sites[site].x))
        .setAngle(9 * Math.sin(t / 500 + sites[site].y))
    }
    this.drops.forEach((a) => a.setVisible(false))
    const drop = (id: string, s: Site) =>
      this.drops
        .get(id)!
        .setVisible(true)
        .setPosition(sites[s].x + 20, sites[s].y - 12 + 5 * Math.sin(t / 215))
    for (const [s, id] of r.available) drop(id, s)
    for (const [id, s] of r.items) {
      if (s === 'you') continue
      if (isActor(s)) {
        const n = r.actor(s)
        if (r.isRunner(n))
          this.drops
            .get(id)!
            .setVisible(true)
            .setPosition(n.pos.x + 50, n.pos.y - 67 + 5 * Math.sin(t / 155))
      } else if (r.time < 45 || r.elapsed >= 50 || r.searched.size >= 3) drop(id, s)
    }
    this.drawAction(r, t)
    this.onFrame(r)
  }
}
