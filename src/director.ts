import { Run, isActor, itemName, type Actor } from './run'
import { destinations, zone, rooms, sites, dist, type Hideout, type Destination } from './map'
import { replySchema, type Decision, type Snapshot } from './protocol'

export function snapshot(r: Run, event: Snapshot['event']): Snapshot {
  const missing = [...r.items].flatMap(([item, owner]) => (owner === 'you' ? [] : [{ item, owner }]))
  const options: Decision[] = []
  function walks(actor: Actor, stops: Destination[]) {
    const n = r.actor(actor)
    if (n.hiding || n.borrowing || n === r.arcade.hunter || n.burst > 0) return
    for (const target of stops)
      if (dist(n.pos, destinations[target]) > 340) options.push({ actor, action: 'MOVE_TO', target })
  }
  walks('Athlete', ['stairs', 'carrom', 'gym', 'sinks'])
  walks('Prankster', ['home', 'game', 'hall', 'office'])
  walks('Sleeper', ['sofa', 'nap'])
  const prank = r.actor('Prankster'),
    holding = r.carried(prank.id)
  if (!prank.hiding && !prank.borrowing && prank !== r.arcade.hunter && r.time > 70 && r.pranks < 2) {
    if (holding) {
      for (const target of ['couch', 'bucket', 'locker', 'files'] as const)
        if (!r.carried(target) && !r.available.has(target))
          options.push({ actor: prank.id, action: 'HIDE_ITEM', item: holding, target })
    } else if (!r.borrowed) {
      for (const { owner, item } of missing)
        if (!isActor(owner)) options.push({ actor: prank.id, action: 'BORROW_ITEM', item, target: owner })
    }
  }
  if (event !== 'opening') {
    if (!r.arcade.hunter && !r.arcade.thrower && r.bellTime <= 0 && r.time > 35) {
      for (const actor of ['Sleeper', 'Prankster'] as const) {
        const n = r.actor(actor)
        if (!r.carried(actor) && !n.borrowing && !n.hiding && n.stunned <= 0 && n.mood !== 'Pillow raid')
          options.push({ actor, action: 'PILLOW_RAID' })
      }
    }
    const gamer = r.carried('Gamer')
    if (gamer) {
      if (!r.actor('Gamer').trading) options.push({ actor: 'Gamer', action: 'REQUEST_TRADE', item: gamer })
      if (r.bellTime <= 0) options.push({ actor: 'Gamer', action: 'DISTRACT', target: 'carrom' })
    }
    if (r.time < r.duration * 0.4)
      for (const { item, owner } of missing)
        if (isActor(owner) && dist(r.actor(owner).pos, r.pos) < 300)
          options.push({ actor: owner, action: 'RETURN_ITEM', item })
    for (const { item } of missing) options.push({ actor: 'Sleeper', action: 'GIVE_CLUE', item })
  }
  return {
    event,
    mode: r.mode,
    time: Math.ceil(r.time),
    player: { room: rooms[zone(r.pos)], extras: [...r.extras], recent: r.recent },
    missing,
    roommates: r.npcs.map((n) => ({
      id: n.id,
      room: rooms[zone(n.pos)],
      personality: n.personality,
      goal: n.goal,
      mood: n.mood,
      trust: n.trust,
      holding: missing.filter((v) => v.owner === n.id).map((v) => v.item),
      recent: n.recent,
    })),
    options,
  }
}
function same(a: Decision, b: Decision) {
  return a.actor === b.actor && a.action === b.action && a.target === b.target && a.item === b.item
}
// The index must resolve to the same legal action at dispatch and execution.
export function applyReply(r: Run, sent: Snapshot, raw: unknown) {
  const result = replySchema.safeParse(raw)
  if (!result.success || r.status !== 'playing' || r.dialogue || r.duel || r.ready) return false
  const { index, line, provider } = result.data
  const picked = sent.options[index]
  if (!picked) return false
  const current = snapshot(r, sent.event).options.find((o) => same(o, picked))
  if (!current) return false
  if (!execute(r, current, line)) return false
  r.source = `${provider} · Live`
  return true
}
function execute(r: Run, d: Decision, line: string) {
  const n = r.actor(d.actor),
    target = d.target!,
    item = d.item!
  let summary = ''
  switch (d.action) {
    case 'MOVE_TO': {
      const to = destinations[target as Destination]
      n.walk(to)
      summary = `${d.actor} → ${rooms[zone(to)]}`
      break
    }
    case 'HIDE_ITEM':
      if (!r.hide(n, item, target as Hideout)) return false
      summary = `Catch the ${d.actor} before he hides your ${itemName(item)}!`
      break
    case 'PILLOW_RAID':
      r.arcade.raid(n)
      summary = `${d.actor} is hunting you! Dash through his pillow.`
      break
    case 'BORROW_ITEM':
      n.borrowing = { item, site: target as Hideout }
      r.borrowed = true
      n.walk(sites[target as Hideout].approach)
      summary = `Prankster is after your ${itemName(item)}!`
      break
    case 'REQUEST_TRADE':
      n.trading = true
      n.mood = 'Bargaining'
      n.walk(destinations.hall, 18)
      summary = 'Gamer → Corridor. Duel him or trade a power bank.'
      break
    case 'RETURN_ITEM':
      r.collect(item)
      n.trust++
      summary = `${d.actor} returned your ${itemName(item)}.`
      break
    case 'DISTRACT':
      n.mood = 'Distracted'
      r.bellTime = 15
      n.walk(destinations.carrom)
      summary = 'Gamer heading for carrom. Grab your gear for free!'
      break
    case 'GIVE_CLUE':
      summary = `${item}: ${r.clue(item, true)}`
      break
  }
  // A quip never sets a location. Only the current owner provides a factual clue.
  const quip = line
    .replace(/^(?:the )?(?:gamer|athlete|prankster|sleeper):\s*/i, '')
    .replace(/^["“]|["”]$/g, '')
  const mentionsPlace =
    /\b(room|40[456]|sofa|couch|bed|bunk|washroom|bucket|stairs|hall|desk|locker|cupboard|carrom|corridor|exit|sinks?|office|backpack)\b/i
  const premature =
    (d.action === 'BORROW_ITEM' || d.action === 'HIDE_ITEM') &&
    /\b(got|grabbed|hid|hidden|took|snatched|stashed|mine|stolen|done)\b/i.test(quip)
  const quote = d.action === 'GIVE_CLUE' || mentionsPlace.test(quip) || premature ? '' : quip
  r.lastDecision = summary
  r.say(quote ? `${summary}  “${quote}”` : summary, 6)
  n.react(
    quote && quote.length <= 30
      ? quote
      : d.action === 'GIVE_CLUE'
        ? 'Check your leads!'
        : d.action === 'HIDE_ITEM'
          ? 'Finders keepers!'
          : d.action === 'PILLOW_RAID'
            ? 'PILLOW FIGHT!'
            : d.actor,
    4,
  )
  r.onCue('notify')
  return true
}
export function localDecision(r: Run, event: Snapshot['event']) {
  r.source = 'Local director'
  if (event !== 'event' || r.ready || r.dialogue) return
  const options = snapshot(r, event).options
  const prank = options.find(
    (d) => d.action === 'HIDE_ITEM' || d.action === 'BORROW_ITEM' || d.action === 'PILLOW_RAID',
  )
  if (prank)
    execute(
      r,
      prank,
      prank.action === 'PILLOW_RAID' ? 'Pillow delivery!' : 'Just borrowing it. Permanently-ish.',
    )
  else if (r.time < 120) r.say(r.hint())
  else {
    const move = options.find((d) => d.actor === 'Athlete' && d.action === 'MOVE_TO')
    if (move) execute(r, move, 'Last one there buys chai!')
  }
}
export function connect(r: Run, active: () => boolean) {
  let disabled = false,
    requested = -Infinity,
    calls = 0
  async function request(event: Snapshot['event']) {
    if (!active() || r.status !== 'playing' || r.ready || r.pending || r.deferred) return
    if (disabled || calls >= 12) {
      localDecision(r, event)
      return
    }
    if (r.elapsed - requested < 5) return
    calls++
    requested = r.elapsed
    r.pending = true
    const sent = snapshot(r, event)
    try {
      const res = await fetch('/api/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sent),
        signal: AbortSignal.timeout(7200),
      })
      const raw = await res.json()
      if (raw?.reason === 'unconfigured') disabled = true
      if (!active()) return
      r.deferred = () => {
        if (!res.ok || !applyReply(r, sent, raw)) localDecision(r, event)
        r.pending = false
      }
    } catch {
      if (active())
        r.deferred = () => {
          localDecision(r, event)
          r.pending = false
        }
    }
  }
  r.onEvent = request
  void request('opening')
}
