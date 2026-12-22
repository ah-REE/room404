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
  Prankster: [
    'Mischievous but fair',
    'Stage a harmless prank',
    'sofa',
    'home',
    'carrom',
    'office',
    'hall',
  ],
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
export type Cue = 'pickup' | 'notify' | 'door' | 'step' | 'tick' | 'win' | 'fail' | 'talk'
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
    this.items.set(
      third,
      pick(['table', 'locker', 'bucket', 'board', 'couch', 'files', 'bunk'] as const),
    )
    if (this.chaos || pick([true, false]))
      this.items.set(
        third === 'Notebook' ? 'ID card' : 'Notebook',
        pick(['Sleeper', 'Prankster'] as const),
      )
    if (this.chaos) {
      this.nextEvent = 13
      this.npcs.forEach((n) => (n.wait *= 0.55))
    }
    this.say('Grab the power bank in your backpack. Then talk to the Gamer in 405.')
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
  clue(item: Item) {
    const id = this.items.get(item)!
    if (id === 'you') return 'Packed'
    if (isActor(id)) return `${id} · ${rooms[zone(this.actor(id).pos)]}`
    return `${sites[id].label} · ${rooms[zone(sites[id].approach)]}`
  }
  hint() {
    if (this.ready) return 'All packed! Head right down the corridor to EXIT.'
    if (this.available.has('bag') && this.carried('Gamer') && this.bellTime <= 0 && this.time >= 65)
      return 'Search the backpack in 404 for a power bank. Tab shows all live leads.'
    const missing = [...this.items].find(([, v]) => v !== 'you')![0]
    return `${missing}: ${this.clue(missing)}`
  }
  get nearest(): Actor | Site | undefined {
    const choices: Array<[string, number]> = []
    for (const n of this.npcs) {
      const d = dist(n.pos, this.pos)
      if (d <= 135 && visible(this.pos, n.pos, 1))
        choices.push([n.id, d - (this.carried(n.id) ? 55 : 15)])
    }
    for (const [id, s] of Object.entries(sites)) {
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
        : `${item} packed!  ${item === 'Power bank' ? `Trade it with the Gamer in ${rooms[zone(this.actor('Gamer').pos)]}.` : item === 'Lost keys' ? 'The Warden will want these back.' : 'Tab for your next lead.'}`,
    )
  }
  finish(status: 'win' | 'fail') {
    this.status = status
    this.dialogue = undefined
    this.onCue(status)
  }
  interact(id = this.nearest) {
    if (this.status !== 'playing' || this.dialogue) return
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
      this.bellTime = 26
      for (const n of this.npcs) {
        if (n.hiding || n.borrowing) continue
        n.mood = 'Distracted'
        n.walk(
          destinations[
            n.id === 'Gamer'
              ? 'carrom'
              : n.id === 'Athlete'
                ? 'hall'
                : n.id === 'Sleeper'
                  ? 'nap'
                  : 'sofa'
          ],
          10,
        )
        n.react(n.id === 'Sleeper' ? 'Five more minutes!' : 'Free dosa?!')
      }
      this.say('Breakfast bluff! The Gamer will hand things over for 26 seconds.')
    } else {
      this.searched.add(id)
      const extra = this.available.get(id),
        item = this.carried(id)
      if (item) this.collect(item)
      else if (extra) {
        this.available.delete(id)
        this.collect(extra)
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
        this.onEvent('interaction')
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
        ? `Your ${item.toLowerCase()}? I’m in ranked. Find me a power bank or wait for breakfast.`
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
        if (this.bellTime > 0 || this.time < 65) choices.push(choice(`Take ${item.toLowerCase()}`, give))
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
    if (this.deferred) {
      const accepted = this.deferred
      this.deferred = undefined
      accepted()
    }
    this.elapsed += dt
    this.time = Math.max(0, 300 - this.elapsed)
    this.noticeTime -= dt
    this.bellTime = Math.max(0, this.bellTime - dt)
    if (this.time <= 0) {
      this.finish('fail')
      return
    }
    for (const n of this.npcs) {
      n.reactionTime -= dt
      const next = n.path[0]
      if (next) {
        const distance = dist(n.pos, next),
          speed = (n.id === 'Athlete' ? 197 : n.id === 'Sleeper' ? 77 : 118) * (this.chaos ? 1.27 : 1)
        const f = Math.min(1, (speed * dt) / (distance || 1))
        n.pos.x += (next.x - n.pos.x) * f
        n.pos.y += (next.y - n.pos.y) * f
        if (f === 1 || distance < 0.1) n.path.shift()
      } else if (n.borrowing) {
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
