import Phaser from 'phaser'
import { floor, person, icon, icons } from './art'
import { W, H, move, sites, zone, type Point, type Site } from './map'
import { Run, isActor } from './run'

export const keys = new Set<string>()
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => keys.clear())
window.addEventListener('keydown', (e) => keys.add(e.code))
export function motion(pos: Point, dt: number) {
  const dir = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  const x = dir('ArrowRight', 'KeyD') - dir('ArrowLeft', 'KeyA'),
    y = dir('ArrowDown', 'KeyS') - dir('ArrowUp', 'KeyW')
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 435 : 275
  const d = (speed * dt) / Math.max(1, Math.hypot(x, y))
  move(pos, x * d, y * d)
}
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
  preload() {
    const load = (key: string, body: string) =>
      this.load.image(key, 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(body))))
    load('floor', floor())
    for (const id in icons) load(id, icon(id))
    for (let i = 0; i < 6; i++) {
      load('person' + i, person(i))
      if (i < 5)
        for (const step of [-1, 1]) {
          load(`walk-${i}-${step}`, person(i, step))
          load(`back-${i}-${step}`, person(i, step, true))
        }
    }
  }
  create() {
    this.add.image(0, 0, 'floor').setOrigin(0).setDisplaySize(W, H)
    const cam = this.cameras.main
    cam.setBounds(0, 0, W, H)
    const resize = () =>
      cam.setZoom(Math.max(innerWidth / 1510, innerHeight / 980, innerWidth / W, innerHeight / H))
    resize()
    this.scale.on('resize', resize)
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
      walking = delta > 0.1 && delta < 50 && i !== 5
    const phase = Math.sin(t / (i === 0 ? 48 : 77))
    const key = walking ? `${dy < -0.15 ? 'back' : 'walk'}-${i}-${phase > 0 ? 1 : -1}` : `person${i}`
    if (a.texture.key !== key) a.setTexture(key)
    if (i === 0 && dx !== 0) a.setFlipX(dx < 0)
    this.shadows[i].setPosition(at.x, at.y)
    a.setPosition(at.x, at.y)
      .setScale(0.76, 0.76 + (walking ? 0.035 * Math.abs(phase) : 0.01 * Math.sin(t / 330 + i)))
      .setAngle(walking ? phase * 4 : 0)
      .setDepth(at.y)
  }
  update(t: number, ms: number) {
    const r = this.run
    if (!r) return
    const pos = r.pos
    if (this.activePlay && r.status === 'playing' && !r.dialogue) {
      const z = zone(pos),
        sec = Math.ceil(r.time)
      const before = { ...pos }
      motion(pos, Math.min(ms, 60) / 1000)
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
    this.actor(5, sites.warden, t)
    this.arrow.setPosition(pos.x, pos.y - 151 + 4 * Math.sin(t / 150))
    r.npcs.forEach((n, i) => {
      this.actor(i + 1, n.pos, t)
      const tag = this.tags[i + 1].setText(n.reactionTime > 0 ? n.reaction : n.id)
      tag.setPosition(Phaser.Math.Clamp(n.pos.x, tag.width / 2, W - tag.width / 2), n.pos.y - 133)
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
    for (const [id, s] of r.items) if (s !== 'you' && !isActor(s)) drop(id, s)
    this.onFrame(r)
  }
}
