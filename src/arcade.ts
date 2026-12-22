import { clear, dist, move, route, sites, visible, zone, type Point } from './map.js'
import type { Run, Roommate, Actor } from './run.js'

export const dashInterval = 1.55
const office = sites.warden.approach
const unit = (x: number, y: number) => {
  const d = Math.hypot(x, y) || 1
  return { x: x / d, y: y / d }
}
const aim = (a: Point, b: Point) => unit(b.x - a.x, b.y - a.y)
type Shot = { pos: Point; dir: Point; life: number }
export type Pillow = Shot & { from: Roommate; reflected: boolean }
export type Toss = Shot & { target: Roommate | 'Warden' }

// All action timings are in game seconds. Only Run.tick advances them, so pause and
// inventory freeze a pillow in mid-air and a restart always has clean state.
export class Arcade {
  direction = { x: 0, y: 1 }
  dashLeft = 0
  dashCooldown = 0
  sliding = { x: 0, y: 0 }
  sprinting = false
  slowed = 0
  invulnerable = 0
  chain = 0
  longest = 0
  chainLeft = 0
  hits = 0
  tags = 0
  parries = 0
  ammo = 2
  tossCooldown = 0
  tosses: Toss[] = []
  payback = new Set<Actor>()
  pillows: Pillow[] = []
  throwTime = 3.4
  thrower?: Roommate
  hunter?: Roommate
  private huntLeft = 0
  private trackIn = 0
  warden = { ...office }
  pursuit = 0
  private grace = 0
  private path: Point[] = []
  private repath = 0
  private finale = false
  effect = (_pos: Point, _word: string, _color: string) => {}
  constructor(private r: Run) {}

  get rank() {
    const t = this.r.elapsed
    return t <= 40 && !this.hits ? 'S' : t <= 65 && this.hits < 3 ? 'A' : t <= 100 ? 'B' : 'C'
  }
  get incoming() {
    return !!this.thrower || this.pillows.some((p) => !p.reflected)
  }
  get counter() {
    return this.pillows.find(
      (p) => !p.reflected && dist(p.pos, this.r.pos) < 248 && visible(this.r.pos, p.pos, 3),
    )
  }
  get aimAt(): Roommate | 'Warden' | undefined {
    const r = this.r
    let target: Roommate | 'Warden' | undefined
    let best = Infinity
    if (this.pursuit && dist(this.warden, r.pos) < 630 && visible(r.pos, this.warden, 4)) {
      target = 'Warden'
      best = dist(this.warden, r.pos) - 110
    }
    for (const n of r.npcs) {
      const d = dist(n.pos, r.pos)
      if (d > 630 || n.stunned > 0 || !visible(r.pos, n.pos, 4)) continue
      const facing = aim(r.pos, n.pos)
      const cost =
        d -
        105 * (this.direction.x * facing.x + this.direction.y * facing.y) +
        (this.payback.has(n.id) ? 170 : 0)
      if (cost < best) {
        best = cost
        target = n
      }
    }
    return target
  }
  get aimName() {
    const n = this.aimAt
    return n === 'Warden' ? n : n?.id
  }
  toss() {
    const r = this.r
    if (r.dialogue || r.duel || r.status !== 'playing' || this.tossCooldown > 0) return
    const target = this.aimAt
    if (!this.ammo || !target) {
      r.say(
        !this.ammo
          ? 'Out of pillows! Pack an item or search a bed to restock.'
          : 'Get a roommate in sight, then press F to throw.',
        2,
      )
      return
    }
    this.ammo--
    this.tossCooldown = 0.7
    const dir = aim(r.pos, target === 'Warden' ? this.warden : target.pos)
    this.tosses.push({ pos: { ...r.pos }, dir, life: 0.86, target })
    r.onCue('throw')
  }
  private poof(n: Roommate, reflected: boolean) {
    n.stunned = 2
    if (this.thrower === n) {
      this.thrower = undefined
      this.throwTime = 2.4
    }
    n.react(
      reflected
        ? 'Betrayed by cotton!'
        : {
            Athlete: 'That was a foul!',
            Sleeper: 'Finally. A pillow.',
            Gamer: 'Reported.',
            Prankster: 'I taught you well.',
          }[n.id],
      2,
    )
    this.r.onCue('bonk')
    if (this.payback.has(n.id)) {
      this.effect(n.pos, 'POOF!', '#fff9df')
      return
    }
    this.payback.add(n.id)
    const all = this.payback.size === this.r.npcs.length
    this.style(all ? 500 : 75, all ? 'PILLOW CHAMP!' : `PAYBACK ${this.payback.size}/4`, {
      x: n.pos.x,
      y: n.pos.y + 72,
    })
    if (all) this.r.onCue('parry')
  }
  get target() {
    const r = this.r
    return r.npcs
      .filter((n) => r.isRunner(n) && dist(n.pos, r.pos) <= 272 && visible(r.pos, n.pos))
      .sort((a, b) => dist(a.pos, r.pos) - dist(b.pos, r.pos))[0]
  }
  steer(x: number, y: number, sprinting: boolean, dt: number) {
    this.sprinting = sprinting && !!(x || y)
    if (this.dashLeft > 0 || !(x || y)) return
    this.direction = unit(x, y)
    const speed = this.slowed > 0 ? 155 : sprinting ? 435 : 275
    // Nudge a straight approach around the door post, never through a wall.
    const p = this.r.pos
    const offset = 400 - (p.x % 800)
    if (
      !x &&
      y &&
      Math.abs(offset) > 74 &&
      Math.abs(offset) < 114 &&
      ((y < 0 && ((p.y >= 699 && p.y < 747) || (p.y >= 1009 && p.y < 1057))) ||
        (y > 0 && ((p.y <= 582 && p.y > 534) || (p.y <= 853 && p.y > 805))))
    ) {
      move(p, Math.sign(offset) * Math.min(speed * dt, Math.abs(offset) - 72), 0)
    }
    move(this.r.pos, this.direction.x * speed * dt, this.direction.y * speed * dt)
  }
  dash() {
    const r = this.r
    if (r.dialogue || r.status !== 'playing' || this.dashCooldown > 0 || r.duel) return
    const target = this.counter ?? this.target
    this.sliding = target ? aim(r.pos, target.pos) : this.direction
    this.slowed = 0
    this.dashLeft = 0.19
    this.dashCooldown = dashInterval
    r.onCue('dash')
    if (target && 'id' in target && dist(target.pos, r.pos) < 85) this.tag(target)
  }
  private style(points: number, label: string, pos: Point) {
    this.chain++
    this.longest = Math.max(this.longest, this.chain)
    this.chainLeft = 8
    const total = points + Math.min(4, this.chain - 1) * 25
    this.r.bonus += total
    this.effect(pos, `${label} +${total}`, '#ffdf4f')
  }
  private tag(n: Roommate) {
    const r = this.r,
      item = r.carried(n.id)
    if (!item || !r.isRunner(n)) return
    this.tags++
    this.dashLeft = 0
    this.dashCooldown = 0
    n.path = []
    n.burst = 0
    n.winded = 0
    n.wait = 2.5
    n.mood = 'Outplayed'
    n.react(n.id === 'Athlete' ? 'My ankle! My pride!' : 'Snitched on myself.')
    this.style(100, 'SNATCH!', r.pos)
    r.collect(item)
    if (!r.ready) r.nextEvent = Math.min(r.nextEvent, r.elapsed + 5.5)
    r.onEvent('interaction')
  }
  private penalty(label: string, seconds: number) {
    this.hits++
    this.chain = 0
    this.chainLeft = 0
    this.invulnerable = 1.6
    this.slowed = 0.85
    this.r.penalty += seconds
    this.r.time = Math.max(0, this.r.time - seconds)
    this.r.onCue('bonk')
    this.effect(this.r.pos, `${label} −${seconds}s`, '#ff8465')
  }
  private chase(dt: number) {
    const r = this.r
    this.grace -= dt
    const inHall = zone(r.pos) >= 6
    if (!this.finale && r.ready && r.bellTime <= 0 && r.time > 20) {
      this.finale = true
      this.grace = 0
      this.pursuit = 0
    }
    if (
      this.pursuit <= 0 &&
      this.grace <= 0 &&
      r.bellTime <= 0 &&
      r.time > 20 &&
      (r.ready || (inHall && (this.sprinting || this.dashLeft > 0) && r.elapsed > 3))
    ) {
      this.pursuit = r.ready ? 13 : r.chaos ? 10 : 7
      this.repath = 0
      this.path = []
      r.onCue('whistle')
      r.recent.unshift('Warden spotted a runner!')
      r.recent.length = Math.min(5, r.recent.length)
      this.effect(this.warden, 'NO RUNNING!', '#ffab60')
    }
    if (this.pursuit > 0) {
      this.pursuit = Math.max(0, this.pursuit - dt)
      const contact = dist(this.warden, r.pos) < 68 && visible(this.warden, r.pos, 1)
      if (!this.pursuit || r.bellTime > 0 || contact) {
        if (contact && r.bellTime <= 0 && this.dashLeft <= 0 && this.invulnerable <= 0) {
          this.penalty('DETENTION!', 10)
        } else if (contact && this.dashLeft > 0) this.style(150, 'JUKE!', r.pos)
        else if (!this.pursuit) this.style(50, 'ESCAPED!', r.pos)
        this.pursuit = 0
        this.grace = 13
        this.path = route(this.warden, office)
      } else if ((this.repath -= dt) <= 0) {
        this.repath = 0.23
        this.path = route(this.warden, { ...r.pos })
      }
    }
    const next = this.path[0]
    if (!next) return
    const speed = this.pursuit > 0 ? (r.chaos ? 345 : 280) : 164
    const ratio = Math.min(1, (speed * dt) / (dist(this.warden, next) || 1))
    this.warden.x += (next.x - this.warden.x) * ratio
    this.warden.y += (next.y - this.warden.y) * ratio
    if (ratio === 1) this.path.shift()
  }
  raid(n: Roommate) {
    this.hunter = n
    this.huntLeft = 9
    this.trackIn = 0
    n.mood = 'Pillow raid'
    if (!this.thrower) this.throwTime = Math.min(this.throwTime, 1.6)
  }
  private pillowFight(dt: number) {
    const r = this.r
    this.tossCooldown = Math.max(0, this.tossCooldown - dt)
    this.tosses = this.tosses.filter((p) => {
      const at = p.target === 'Warden' ? this.warden : p.target.pos
      p.life -= dt
      // A little aim assist on moving targets. A wall or a well-timed turn
      // into a doorway can still block the throw.
      if (visible(p.pos, at, 3)) p.dir = aim(p.pos, at)
      p.pos.x += p.dir.x * 930 * dt
      p.pos.y += p.dir.y * 930 * dt
      if (p.life <= 0 || !clear(p.pos.x, p.pos.y, 3)) return false
      if (dist(p.pos, at) > 55 || !visible(p.pos, at, 3)) return true
      if (p.target !== 'Warden') this.poof(p.target, false)
      else if (this.pursuit) {
        this.pursuit = 0
        this.grace = 10
        this.path = route(this.warden, office)
        this.style(100, 'CLASS DISMISSED!', at)
        r.onCue('parry')
      }
      return false
    })
    // A raid sends the selected roommate through the actual doorways. Once
    // he has a clear shot, he stops to wind up and then resumes his schedule.
    if (this.hunter) {
      const n = this.hunter
      this.huntLeft -= dt
      if (this.huntLeft <= 0 || n.stunned > 0 || n.hiding || n.borrowing || r.bellTime > 0) {
        this.hunter = undefined
        if (n.mood === 'Pillow raid') n.mood = 'Relaxed'
      } else if ((this.trackIn -= dt) <= 0) {
        this.trackIn = 0.33
        if (dist(n.pos, r.pos) < 450 && visible(n.pos, r.pos, 4)) n.path = []
        else n.walk({ ...r.pos }, 1.5)
      }
    }
    this.throwTime -= dt
    if (!this.thrower && this.throwTime <= 0.65 && r.bellTime <= 0) {
      const candidate = (this.hunter ? [this.hunter] : r.npcs).find(
        (n) =>
          n.stunned <= 0 &&
          (n.id === 'Prankster' || n.id === 'Sleeper' || (r.chaos && n.id === 'Gamer')) &&
          dist(r.pos, n.pos) > 120 &&
          dist(r.pos, n.pos) < 675 &&
          visible(n.pos, r.pos, 4),
      )
      if (candidate) {
        this.thrower = candidate
        this.throwTime = 0.65
        candidate.react(candidate.id === 'Sleeper' ? 'KEEP IT DOWN!' : 'Pillow delivery!', 1.4)
        r.onCue('windup')
      }
    }
    if (this.thrower && this.throwTime <= 0) {
      const from = this.thrower
      this.thrower = undefined
      this.throwTime = r.chaos ? 2.4 : 4.6
      if (this.hunter === from) {
        this.hunter = undefined
        from.mood = 'Relaxed'
      }
      if (r.bellTime <= 0 && from.stunned <= 0 && visible(from.pos, r.pos, 4)) {
        this.pillows.push({
          pos: { ...from.pos },
          dir: aim(from.pos, r.pos),
          from,
          life: 1.8,
          reflected: false,
        })
        r.onCue('throw')
      }
    }
    this.pillows = this.pillows.filter((p) => {
      p.life -= dt
      const step = dt * (p.reflected ? 840 : r.chaos ? 555 : 435)
      if (p.reflected) p.dir = aim(p.pos, p.from.pos)
      p.pos.x += step * p.dir.x
      p.pos.y += step * p.dir.y
      if (p.life <= 0 || !clear(p.pos.x, p.pos.y, 3)) return false
      if (p.reflected) {
        if (dist(p.pos, p.from.pos) < 60) {
          this.poof(p.from, true)
          return false
        }
      } else if (dist(p.pos, r.pos) < (this.dashLeft > 0 ? 104 : 59) && visible(p.pos, r.pos, 1)) {
        if (this.dashLeft > 0) {
          p.reflected = true
          p.life = 1.2
          this.parries++
          this.dashCooldown = 0
          this.style(125, 'PARRY!', r.pos)
          r.onCue('parry')
        } else {
          if (this.invulnerable <= 0) this.penalty('POOF!', 5)
          return false
        }
      }
      return true
    })
  }
  tick(dt: number) {
    this.chainLeft = Math.max(0, this.chainLeft - dt)
    if (!this.chainLeft) this.chain = 0
    this.slowed = Math.max(0, this.slowed - dt)
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    this.dashCooldown = Math.max(0, this.dashCooldown - dt)
    const r = this.r
    if (this.dashLeft > 0) {
      const d = Math.min(this.dashLeft, dt) * 1320
      move(r.pos, this.sliding.x * d, this.sliding.y * d)
      for (const n of r.npcs)
        if (r.isRunner(n) && dist(r.pos, n.pos) < 95 && visible(r.pos, n.pos, 1)) {
          this.tag(n)
          break
        }
    }
    this.pillowFight(dt)
    this.chase(dt)
    this.dashLeft = Math.max(0, this.dashLeft - dt)
  }
}
