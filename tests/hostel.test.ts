import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, modes, isActor, type Actor } from '../src/run'
import {
  clear,
  destinations,
  dist,
  move,
  rooms,
  route,
  sites,
  spawn,
  visible,
  zone,
  type Point,
} from '../src/map'
import { applyReply, localDecision, snapshot } from '../src/director'
import { snapshotSchema } from '../src/protocol'

test('all rooms, search points, NPC stops and the exit connect through actual clear segments', () => {
  const targets = [...Object.values(sites).map((s) => s.approach), ...Object.values(destinations)]
  assert.equal(new Set(targets.map(zone)).size, rooms.length)
  for (const end of targets) {
    const path = route(spawn, end)
    assert.ok(path.length, JSON.stringify(end))
    let a = spawn
    for (const b of path) {
      assert.ok(visible(a, b), JSON.stringify([a, b]))
      a = b
    }
    assert.equal(dist(a, end), 0)
  }
  const p = { ...spawn }
  move(p, -550, 0)
  assert.ok(p.x > 245 && p.x < 260, 'bed')
  const desk = { x: 506, y: 267 }
  move(desk, 0, -300)
  assert.ok(desk.y >= 237, 'desk')
  const wall = { x: 557, y: 756 }
  move(wall, 0, -550)
  assert.ok(wall.y >= 698, 'wall')
  for (const x of [400, 1200, 2000]) {
    const door = { x, y: 500 }
    move(door, 0, 590)
    assert.ok(Math.abs(door.y - 1090) < 1e-6)
  }
})

// Continuous simulated input, with the same collision solver and interaction selector as Phaser.
function walk(r: Run, getGoal: () => Point, who?: Actor) {
  for (let frame = 0; frame < 2000; frame++) {
    const target = getGoal()
    if (who ? r.nearest === who : dist(r.pos, target) < 2) return
    const path = route(r.pos, target)
    assert.ok(path.length, JSON.stringify([r.pos, target]))
    const point = path.find((p) => dist(p, r.pos) > 0.01) ?? target
    const speed = Math.min(1, 14.5 / dist(r.pos, point))
    move(r.pos, (point.x - r.pos.x) * speed, (point.y - r.pos.y) * speed)
    r.tick(1 / 30)
    assert.ok(clear(r.pos.x, r.pos.y))
    assert.equal(r.status, 'playing')
  }
  assert.fail(`could not reach ${who || JSON.stringify(getGoal())} from ${JSON.stringify(r.pos)}`)
}
for (const [i, mode] of modes.entries())
  test(`${mode}: recover the whole inventory and leave on foot`, () => {
    const r = new Run(mode, 4234102 + i)
    r.onEvent = (e) => localDecision(r, e)
    r.interact('exit')
    assert.equal(r.status, 'playing')
    walk(r, () => sites.bag.approach)
    r.interact()
    assert.ok(r.extras.has('Power bank'))
    for (const [item] of r.items) {
      let attempts = 0
      while (r.items.get(item) !== 'you') {
        assert.ok(++attempts < 6, item)
        const owner = r.items.get(item)!
        if (owner === 'you') break
        if (isActor(owner)) {
          walk(r, () => r.actor(owner).pos, owner)
          r.interact()
          assert.equal(r.dialogue?.who, owner)
          r.dialogue!.choices[0].do()
        } else {
          walk(r, () => sites[owner].approach)
          if (r.nearest !== owner) r.tick(1)
          r.interact()
          r.dialogue?.choices.at(-1)?.do()
        }
      }
    }
    assert.ok(r.ready)
    assert.ok(r.bonus >= 75)
    walk(r, () => sites.exit.approach)
    r.interact()
    assert.equal(r.status, 'win')
    assert.ok(r.score > 1500)
  })

test('seeded daily assignments, loss and clean restart', () => {
  const a = new Run(modes[2]),
    b = new Run(modes[2])
  assert.deepEqual(a.items, b.items)
  const before = { ...a.actor('Athlete').pos }
  for (let i = 0; i < 3001; i++) a.tick(0.1)
  assert.notDeepEqual(before, a.actor('Athlete').pos)
  assert.equal(a.status, 'fail')
  assert.equal(a.time, 0)
  assert.equal(b.time, 300)
  assert.equal(b.count, 0)
  assert.equal(b.status, 'playing')
})
test('director rejects malformed, unauthorized and stale decisions; a valid fixture drives a walk', () => {
  const r = new Run('Hostel Chaos', 9)
  const s = snapshot(r, 'opening')
  assert.ok(snapshotSchema.safeParse(s).success)
  const response = { provider: 'Gemini', index: 0, line: 'Practice waits for no one!' }
  const before = JSON.stringify(snapshot(r, 'opening'))
  for (const malformed of [
    null,
    {},
    { ...response, index: 22 },
    { ...response, index: -1 },
    { ...response, line: '<img>' },
    { ...response, target: 'moon' },
  ]) {
    assert.equal(applyReply(r, s, malformed), false)
    assert.equal(JSON.stringify(snapshot(r, 'opening')), before)
  }
  const n = r.actor(s.options[0].actor),
    start = { ...n.pos }
  assert.equal(applyReply(r, s, response), true)
  r.tick(0.05)
  assert.ok(dist(start, n.pos) > 0)
  const index = s.options.findIndex((o) => o.action === 'BORROW_ITEM' || o.action === 'HIDE_ITEM')
  assert.ok(index >= 0)
  r.collect(s.options[index].item!)
  assert.equal(applyReply(r, s, { ...response, index }), false)
  assert.equal(r.count, 1)
})
test('a model clue cannot send the player to an invented location', () => {
  const r = new Run('Morning Rush', 17)
  const s = snapshot(r, 'event')
  const index = s.options.findIndex((o) => o.action === 'GIVE_CLUE')
  assert.ok(applyReply(r, s, { index, provider: 'Groq', line: 'It is on the sofa!' }))
  assert.equal(r.message, `${s.options[index].item}: Gamer · Room 405`)
})
test('a borrowed object follows its carrier, survives a hide, and remains recoverable exactly once', () => {
  const r = new Run('Morning Rush', 541)
  const prank = r.actor('Prankster')
  const carried = r.carried(prank.id)
  if (carried) r.collect(carried)
  function decide(action: string) {
    const s = snapshot(r, 'event')
    const index = s.options.findIndex((o) => o.action === action)
    assert.ok(index >= 0)
    assert.ok(applyReply(r, s, { index, provider: 'Groq', line: 'Finders keepers.' }))
    for (let i = 0; i < 900 && (prank.borrowing || prank.hiding); i++) r.tick(1 / 30)
    return s.options[index]
  }
  const stolen = decide('BORROW_ITEM').item!
  assert.equal(r.items.get(stolen), 'Prankster')
  const hidden = decide('HIDE_ITEM')
  assert.equal(r.items.get(stolen), hidden.target)
  assert.equal(r.carried('Prankster'), undefined)
  const count = r.count
  r.collect(stolen)
  r.collect(stolen)
  assert.equal(r.count, count + 1)
})
