import {
  destinations,
  dist,
  hideouts,
  rooms,
  route,
  sites,
  spawn,
  visible,
  zone,
  type Point,
  type Hideout,
  type Site,
  type Destination,
} from './map.js'
import { Arcade } from './arcade.js'

export const cast = ['Gamer', 'Sleeper', 'Athlete', 'Prankster'] as const
export type Actor = (typeof cast)[number]
export const modes = ['Morning Rush', 'Hostel Chaos', 'Daily Challenge'] as const
export type Mode = (typeof modes)[number]
export const belongings = ['Charger', 'Headphones', 'Sneakers', 'Bottle', 'Notebook', 'ID card'] as const
export type Item = (typeof belongings)[number]
export const itemName = (item: Item) => (item === 'ID card' ? item : item.toLowerCase())
export type Extra = 'Power bank' | 'Lost keys'
export type Owner = Actor | Hideout | 'you'
export const isActor = (id: string): id is Actor => cast.some((c) => c === id)
export type Choice = { title: string; do: () => void }
const bios = {
  Gamer: ['Competitive, easily distracted', 'Keep the match alive', 'game', 'hall', 'game', 'sofa'],
  Sleeper: ['Groggy, hates noise', 'Find somewhere quiet', 'nap', 'sofa', 'nap', 'sinks'],
  Athlete: [
    'Competitive, always in motion',
    'Get to practice',
    'gym',
    'stairs',
    'sinks',
    'gym',
    'carrom',
    'stairs',
  ],
  Prankster: ['Mischievous but fair', 'Stage a harmless prank', 'sofa', 'home', 'carrom', 'office', 'hall'],
} as const
export class Roommate {
  pos: Point
  path: Point[] = []
  mood = 'Relaxed'
  trust = 0
  recent: string[] = []
  schedule: Destination[]
  index = 0
  goal: string
  personality: string
  wait: number
  reaction = ''
  reactionTime = 0
  hiding?: { item: Item; site: Hideout }
  borrowing?: { item: Item; site: Hideout }
  trading = false
  stunned = 0
  burst = 0
  winded = 0
  constructor(public id: Actor) {
    const [personality, goal, ...stops] = bios[id]
    this.personality = personality
    this.goal = goal
    this.schedule = stops
    this.pos = { ...destinations[stops[0]] }
    this.wait = { Athlete: 6, Gamer: 28, Sleeper: 38, Prankster: 14 }[id]
  }
  react(line: string, time = 3) {
    this.reaction = line
    this.reactionTime = time
    this.recent = [line, ...this.recent].slice(0, 3)
  }
  walk(to: Point, wait = 9) {
    this.path = route(this.pos, to)
    this.wait = wait
  }
}
export type Cue =
  | 'pickup'
  | 'notify'
  | 'door'
  | 'step'
  | 'tick'
  | 'win'
  | 'fail'
  | 'talk'
  | 'dash'
  | 'bonk'
  | 'parry'
  | 'throw'
  | 'whistle'
  | 'windup'
export const dateKey = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
export class Run {
  pos = { ...spawn }
  npcs = cast.map((id) => new Roommate(id))
  items = new Map<Item, Owner>()
  extras = new Set<Extra>()
  available = new Map<Hideout, Extra>([
    ['bag', 'Power bank'],
    ['basin', 'Lost keys'],
  ])
  searched = new Set<Hideout>()
  time = 300
  elapsed = 0
  penalty = 0
  arcade = new Arcade(this)
  duel?: { phase: number; hits: number; misses: number; item: Item; feedback: string }
  status: 'playing' | 'win' | 'fail' = 'playing'
  message = ''
  noticeTime = 0
  bonus = 0
  bellTime = 0
  pranks = 0
  borrowed = false
  source = 'Local director'
  lastDecision = ''
  pending = false
  deferred?: () => void
  nextEvent = 24
  recent: string[] = []
  dialogue?: { who: Actor; text: string; choices: Choice[] }
  onCue = (_cue: Cue) => {}
  onEvent = (_event: 'interaction' | 'event') => {}
  onPickup = (_item: Item | Extra) => {}
  day = dateKey()
  constructor(
    public mode: Mode,
    seed = mode === modes[2]
      ? Number(dateKey().replaceAll('-', ''))
      : Math.floor(Math.random() * 4294967296),
  ) {
    const pick = <T>(list: readonly T[]): T => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return list[Math.floor((seed / 4294967296) * list.length)]
    }
    this.items.set(pick(['Charger', 'Headphones'] as const), 'Gamer')
    this.items.set(pick(['Sneakers', 'Bottle'] as const), 'Athlete')
    const third = pick(['Notebook', 'ID card'] as const)
    this.items.set(third, 'Prankster')
    const prankster = this.actor('Prankster')
    prankster.pos = { x: 410, y: 562 }
    prankster.wait = 2.3
    prankster.index = 1
    prankster.react('Finders keepers!', 2.4)
    if (mode !== modes[2] || pick([true, true, false]))
      this.items.set(
        third === 'Notebook' ? 'ID card' : 'Notebook',
        pick(['bucket', 'board', 'couch', 'files', 'locker', 'Sleeper'] as const),
      )
    this.time = this.duration
    if (this.chaos) {
      this.nextEvent = 13
      this.npcs.forEach((n) => (n.wait *= 0.55))
    }
    this.say(`He’s got your ${itemName(third)}! Dash into the Prankster before he escapes.`)
  }
  get duration() {
    return this.chaos ? 90 : 300
  }
  get chaos() {
    return this.mode === modes[1]
  }
  get count() {
    return [...this.items.values()].filter((v) => v === 'you').length
  }
  get ready() {
    return this.count === this.items.size
  }
  get score() {
    return Math.round(
      (this.count * 250 + this.bonus + (this.status === 'win' ? 500 + Math.floor(this.time) * 5 : 0)) *
        (this.chaos ? 1.5 : 1),
    )
  }
  get scoreKey() {
    return 'room404:' + this.mode + (this.mode === modes[2] ? this.day : '')
  }
  actor(id: Actor) {
    return this.npcs.find((n) => n.id === id)!
  }
  carried(id: Owner) {
    return [...this.items].find(([, owner]) => owner === id)?.[0]
  }
  say(message: string, seconds = 5) {
    this.noticeTime = seconds
    this.message = message
    this.recent = [message, ...this.recent].slice(0, 5)
  }
  clue(item: Item, exact = false) {
    const id = this.items.get(item)!
    if (id === 'you') return 'Packed'
    if (isActor(id)) return `${id} · ${rooms[zone(this.actor(id).pos)]}`
    const room = rooms[zone(sites[id].approach)]
    return exact || this.time < 45 || this.elapsed > 50 || this.searched.size >= 3
      ? `${sites[id].label} · ${room}`
      : `Search ${room}`
  }
  isRunner(n: Roommate) {
    return (n.id === 'Athlete' || n.id === 'Prankster') && !!this.carried(n.id)
  }
  get pointer() {
    return this.duel ? (1 - Math.abs((this.duel.phase % 2) - 1)) * 100 : 0
  }
  get goal() {
    return [67, 31, 56][this.duel?.hits ?? 0]
  }
  get tolerance() {
    return Math.min(28, (this.chaos ? 11 : 15) + (this.duel?.misses ?? 0) * 4)
  }
  duelHit() {
    const d = this.duel
    if (!d) return
    if (Math.abs(this.pointer - this.goal) > this.tolerance) {
      this.onCue('bonk')
      d.feedback = this.pointer < this.goal ? 'Too far left!' : 'Too far right!'
      d.misses++
      d.phase = 0
      this.arcade.effect(this.pos, 'LAG!', '#ff8465')
      return
    }
    this.onCue('parry')
    d.feedback = d.hits ? 'Nice! One more.' : 'Nice timing!'
    d.hits++
    d.phase = 0
    if (d.hits === 3) {
      this.duel = undefined
      const points = d.misses === 0 ? 200 : 100
      this.bonus += points
      this.arcade.effect(this.pos, `CLUTCH! +${points}`, '#ffdf4f')
      this.actor('Gamer').react('I blame the Wi-Fi.')
      this.collect(d.item)
      this.onEvent('interaction')
    }
  }
  hint() {
    if (this.ready) return 'All packed! Head right down the corridor to EXIT.'
    if (this.carried('Prankster') && this.elapsed < 9)
      return 'Space to dash into the red cap! Cut him off at the doorway.'
    if (this.carried('Gamer') && !this.extras.has('Power bank') && this.available.has('bag'))
      return `Gamer · ${rooms[zone(this.actor('Gamer').pos)]} — beat him at Lag Spike or trade a power bank.`
    const missing = [...this.items].find(([, v]) => v !== 'you')![0]
    return `${missing}: ${this.clue(missing)}`
  }
  get nearest(): Actor | Site | undefined {
    const choices: Array<[string, number]> = []
    for (const n of this.npcs) {
      const d = dist(n.pos, this.pos)
      const reach = this.isRunner(n) && !n.winded && !n.stunned && this.time > 30 ? 68 : 135
      if (d <= reach && visible(this.pos, n.pos, 1))
        choices.push([n.id, d - (this.carried(n.id) ? 55 : 15)])
    }
    for (const [id, s] of Object.entries(sites)) {
      if (id === 'warden' && dist(this.arcade.warden, sites.warden.approach) > 100) continue
      const d = dist(this.pos, s)
      if (d < 165 && dist(this.pos, s.approach) < 162 && visible(this.pos, s.approach, 3)) {
        const useful = this.carried(id as Owner) || this.available.has(id as Hideout)
        choices.push([id, d - (id === 'exit' && this.ready ? 230 : useful ? 130 : 43)])
      }
    }
    return choices.sort((a, b) => a[1] - b[1])[0]?.[0] as Actor | Site | undefined
  }
  collect(item: Item | Extra) {
    if (item === 'Power bank' || item === 'Lost keys') this.extras.add(item)
    else {
      if (this.items.get(item) === 'you') return
      this.items.set(item, 'you')
      this.arcade.ammo = Math.min(3, this.arcade.ammo + 1)
      for (const n of this.npcs) {
        if (n.hiding?.item === item) n.hiding = undefined
        if (n.borrowing?.item === item) {
          n.borrowing = undefined
          n.react('Too slow!')
        }
      }
      this.lastDecision = ''
    }
    this.onCue('pickup')
    this.onPickup(item)
    this.say(
      this.ready
        ? this.hint()
        : `${item} packed!  ${item === 'Power bank' ? `Trade it with the Gamer in ${rooms[zone(this.actor('Gamer').pos)]}.` : item === 'Lost keys' ? 'The Warden will want these back.' : this.count === 1 ? 'WASD to move. Tab for leads. Shift to sprint.' : 'Tab for your next lead.'}`,
      3,
    )
  }
  finish(status: 'win' | 'fail') {
    this.status = status
    this.dialogue = undefined
    this.onCue(status)
  }
  interact(id = this.nearest) {
    if (this.status !== 'playing' || this.dialogue || this.duel) return
    if (!id) {
      this.say('Get closer to a sparkle or a roommate. Press Tab for leads.', 2)
      return
    }
    if (isActor(id)) return this.talk(this.actor(id))
    if (id === 'exit') {
      if (this.ready) this.finish('win')
      else this.say(`Still missing ${this.items.size - this.count}. ${this.hint()}`)
      return
    }
    if (id === 'warden') {
      if (this.extras.delete('Lost keys')) {
        this.bonus += 100
        this.say(`“My keys! +100. ${this.hint()}”`)
      } else this.say(`“No running! Seen my keys by the sinks? ${this.hint()}”`)
    } else if (id === 'bell') {
      if (this.bellTime > 0) {
        this.say('They’re still looking for breakfast. Give it a minute.')
        return
      }
      this.bellTime = 15
      for (const n of this.npcs) {
        if (n.hiding || n.borrowing) continue
        n.mood = 'Distracted'
        n.walk(
          destinations[
            n.id === 'Gamer' ? 'carrom' : n.id === 'Athlete' ? 'hall' : n.id === 'Sleeper' ? 'nap' : 'sofa'
          ],
          10,
        )
        n.react(n.id === 'Sleeper' ? 'Five more minutes!' : 'Free dosa?!')
      }
      this.say('Free dosa! Warden distracted. Grab your gear for 15 seconds.')
    } else {
      this.searched.add(id)
      const extra = this.available.get(id),
        item = this.carried(id)
      if (item) this.collect(item)
      else if (extra) {
        this.available.delete(id)
        this.collect(extra)
      } else if ((id === 'bed' || id === 'bunk') && this.arcade.ammo < 3) {
        this.arcade.ammo = 3
        this.say('Pillows restocked! Press F to throw at a roommate in sight.')
      } else this.say(`${sites[id].label}: ${empty[id]}  ${this.hint()}`)
    }
    this.onCue('notify')
    this.onEvent('interaction')
  }
  talk(n: Roommate) {
    const item = this.carried(n.id),
      bank = this.extras.has('Power bank')
    const choice = (title: string, action: () => void): Choice => ({
      title,
      do: () => {
        if (!this.dialogue) return
        this.dialogue = undefined
        action()
        if (!this.duel) this.onEvent('interaction')
      },
    })
    const give = () => {
      if (item && this.items.get(item) === n.id) {
        this.collect(item)
        n.trust++
        n.react('We’re even!')
        n.mood = 'Relieved'
        n.trading = false
      }
    }
    const lead = choice('Ask for a lead', () => {
      this.say(this.hint())
      n.react('You owe me chai.')
    })
    const choices: Choice[] = []
    let text = ''
    if (n.id === 'Gamer') {
      text = item
        ? `Beat me at Lag Spike and you get your ${item.toLowerCase()} back. Or keep my laptop alive.`
        : 'I have a lecture too. It’s called Advanced Respawning.'
      if (item) {
        if (bank)
          choices.push(
            choice('Trade power bank  +75', () => {
              this.extras.delete('Power bank')
              this.bonus += 75
              give()
            }),
          )
        if (this.bellTime > 0 || this.time < 25) choices.push(choice(`Take ${item.toLowerCase()}`, give))
        choices.push(
          choice('Play Lag Spike', () => {
            this.duel = { phase: 0, hits: 0, misses: 0, item, feedback: 'First to three!' }
          }),
        )
        choices.push(
          choice('Where’s the spare?', () =>
            this.say('Check your backpack by the bed in 404, or ring the brass bell in the corridor.'),
          ),
        )
        n.trading = true
      }
    } else if (n.id === 'Athlete') {
      text = item
        ? `Wait, ${item === 'Sneakers' ? 'these sneakers are' : 'this bottle is'} yours? That explains the name tag.`
        : 'You’re quick. Ever considered running to class professionally?'
      if (item)
        choices.push(
          choice('Catch and reclaim', () => {
            give()
            n.walk(destinations.gym)
          }),
        )
    } else if (n.id === 'Sleeper') {
      text = item
        ? `Mmm… your ${itemName(item)} makes a terrible pillow.`
        : n.trust < 0
          ? 'It is now tomorrow. Try again tomorrow.'
          : 'Attendance is a state of mind.'
      if (item)
        choices.push(
          choice('Quietly retrieve', () => {
            this.bonus += 50
            give()
            n.react('Z z z')
          }),
        )
      choices.push(
        choice('Wake him up', () => {
          n.trust--
          n.mood = 'Irritated'
          n.react('BRO.')
          n.walk(destinations.sofa)
          this.say(`He’s moving to the sofa. ${this.hint()}`)
        }),
      )
    } else {
      text = item
        ? `Okay, you got me. I was giving your ${itemName(item)} a campus tour.`
        : 'Technically, nothing is lost if I know where it is.'
      if (item) choices.push(choice('Call his bluff', give))
    }
    if (!choices.length || !item) choices.push(lead)
    choices.push(choice('Leave', () => n.react('Later!')))
    this.dialogue = { who: n.id, text, choices }
    n.recent = ['Met the player', ...n.recent].slice(0, 3)
    this.onCue('talk')
  }
  hide(n: Roommate, item: Item, site: Hideout) {
    if (
      this.pranks >= 2 ||
      this.time < 70 ||
      this.items.get(item) !== n.id ||
      this.carried(site) ||
      this.available.has(site) ||
      !hideouts.includes(site)
    )
      return false
    n.hiding = { item, site }
    n.walk(sites[site].approach)
    n.react('Nothing to see here…')
    this.pranks++
    this.say(`Catch the ${n.id}! He’s about to hide your ${itemName(item)}.`)
    return true
  }
  tick(dt: number) {
    if (this.status !== 'playing' || this.dialogue) return
    this.elapsed += dt
    this.time = Math.max(0, this.duration - this.elapsed - this.penalty)
    if (this.time <= 0) {
      this.duel = undefined
      this.finish('fail')
      return
    }
    if (this.duel) {
      this.duel.phase += dt * (1.15 + 0.2 * this.duel.hits)
      return
    }
    if (this.deferred) {
      const accepted = this.deferred
      this.deferred = undefined
      accepted()
    }
    this.noticeTime -= dt
    this.bellTime = Math.max(0, this.bellTime - dt)
    for (let remaining = dt; remaining > 0; remaining -= 1 / 60)
      this.arcade.tick(Math.min(1 / 60, remaining))
    if (this.time <= 0) {
      this.finish('fail')
      return
    }
    for (const n of this.npcs) {
      n.reactionTime -= dt
      n.stunned = Math.max(0, n.stunned - dt)
      if (n.stunned > 0 || this.arcade.thrower === n) continue
      if (n.id === 'Prankster' && this.elapsed < 2.2) continue
      if (this.isRunner(n) && this.time > 25) {
        if (n.winded > 0) {
          n.winded = Math.max(0, n.winded - dt)
          continue
        }
        if (n.burst > 0) {
          n.burst -= dt
          if (n.burst <= 0) {
            n.winded = 2.7
            n.react('Time out! …chai?', 2.7)
            continue
          }
        } else if (dist(n.pos, this.pos) < 320 && visible(n.pos, this.pos, 4)) {
          n.burst = this.chaos ? 3.7 : 2.5
          n.react(n.id === 'Athlete' ? 'Catch me!' : 'NO REFUNDS!', 1.5)
          if (!n.hiding && !n.borrowing && this.bellTime <= 0) {
            const escape = n.pos.x < 1200 ? destinations.stairs : destinations.sinks
            n.walk(escape)
          }
        }
      } else {
        n.burst = 0
        n.winded = 0
      }
      const next = n.path[0]
      if (next) {
        const distance = dist(n.pos, next),
          speed =
            this.arcade.hunter === n
              ? 264
              : n.burst > 0
                ? this.chaos
                  ? 405
                  : 346
                : (n.id === 'Athlete' ? 197 : n.id === 'Sleeper' ? 77 : 118) * (this.chaos ? 1.27 : 1)
        const f = Math.min(1, (speed * dt) / (distance || 1))
        n.pos.x += (next.x - n.pos.x) * f
        n.pos.y += (next.y - n.pos.y) * f
        if (f === 1 || distance < 0.1) n.path.shift()
      } else if (this.arcade.hunter === n) continue
      else if (n.borrowing) {
        const { item, site } = n.borrowing
        if (this.items.get(item) === site && this.time > 70 && !this.carried(n.id)) {
          this.items.set(item, n.id)
          n.react('Mine now!')
          this.lastDecision = `The ${n.id} grabbed your ${itemName(item)}! Catch him.`
          this.say(this.lastDecision)
          n.walk(destinations.sofa)
        }
        n.borrowing = undefined
      } else if (n.hiding) {
        const { item, site } = n.hiding
        if (this.items.get(item) === n.id && !this.carried(site)) {
          this.items.set(item, site)
          this.searched.delete(site)
          this.lastDecision = `The ${n.id} hid your ${itemName(item)}. Check the ${sites[site].label.toLowerCase()}.`
          this.say(this.lastDecision)
          this.onCue('notify')
        }
        n.hiding = undefined
      } else if ((n.wait -= dt) <= 0) {
        n.index = (n.index + 1) % n.schedule.length
        n.walk(
          destinations[n.schedule[n.index]],
          (n.id === 'Athlete' ? 4 : n.id === 'Sleeper' ? 24 : 12) * (this.chaos ? 0.48 : 1),
        )
        if (n.id === 'Athlete' && this.carried(n.id)) n.react('Late for practice!')
      }
    }
    if (this.elapsed >= this.nextEvent) {
      this.nextEvent += this.chaos ? 21 : 39
      this.onEvent('event')
    }
  }
}
const empty: Record<Hideout, string> = {
  bag: 'Just crumbs and last term’s timetable.',
  table: 'Three pens. None work.',
  bed: 'A suspiciously warm pillow.',
  gameDesk: 'An unpaid electricity bill.',
  bunk: 'Two alarms, both snoozed.',
  trunk: 'Do not inhale.',
  locker: 'Protein powder, mostly air.',
  basin: 'No soap. Classic.',
  bucket: 'Someone’s soaking a single sock.',
  couch: 'Enough coins for chai.',
  board: 'The queen is missing too.',
  files: 'A pile of unsigned leave forms.',
}
