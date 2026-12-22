import Phaser from 'phaser'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/nunito/latin-900.css'
import '@fontsource/kalam/latin-700.css'
import './style.css'
import { World, keys } from './world'
import { Run, modes, type Mode, isActor, cast, dateKey } from './run'
import { rooms, sites, zone } from './map'
import { icon, person } from './art'
import { sound, prefs, unlock } from './audio'
import { connect } from './director'

const ui = document.querySelector<HTMLDivElement>('#ui')!
const world = new World()
type Panel =
  | 'menu'
  | 'modes'
  | 'settings'
  | 'help'
  | 'intro'
  | 'playing'
  | 'inventory'
  | 'pause'
  | 'results'
let panel: Panel = 'menu',
  mode: Mode = modes[0],
  ready = false,
  selection = 0,
  previous = '',
  best = 0,
  highlight = ''
const clock = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
function button(id: string, title: string, cls = '') {
  return `<button class="${cls}" data-action="${id}">${title}</button>`
}
const pathIcon = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`
const images = {
  play: 'M6 4L20 12L6 20Z',
  modes: 'M7 6h10q3 0 4 5l1 7q-1 4-7-2H9q-6 6-7 2l1-7q1-5 4-5M6 11h4M8 9v4M15 12h.1M18 10h.1',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M9 9q0-3 3-3c4 0 4 4 2 5l-2 2v1M12 17v.1',
  settings:
    'M10 2h4l.6 2.6 2 .9L19 4l2 3-1 2 .7 2 2.3 1v3l-3 1-1 1 .6 3-3 1.5-2-2-2 .4L11 22H8l-.7-3-2-1-2 .3L2 15l2-2v-2L2 9l1.7-3L6 7l2-2zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  trophy: 'M6 3h12v5q0 7-6 7T6 8zM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 15v5m-5 1h10',
  sound: 'M3 9v6h4l6 5V4L7 9ZM16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M3 9v6h4l6 5V4L7 9ZM17 10l5 5m0-5-5 5',
  time: 'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 8v5l4 2M2 6l4-4M22 6l-4-4',
  pause: 'M8 5v14M16 5v14',
  back: 'M6 6l12 12M18 6 6 18',
}
const sym = (id: keyof typeof images) => pathIcon(images[id])
function score(m: Mode) {
  return Number(localStorage.getItem('room404:' + m + (m === modes[2] ? dateKey() : '')) || 0)
}
const backdrop = `<div class="backdrop"></div>`
function screen(p: Panel) {
  panel = p
  world.activePlay = p === 'playing'
  keys.clear()
  previous = ''
  if (p === 'menu') world.run = undefined
  ui.className = p
  draw()
}
function start() {
  if (!ready) return
  const run = new Run(mode)
  world.run = run
  selection = 0
  highlight = ''
  run.onCue = sound
  run.onPickup = (id) => {
    highlight = id
    world.celebrate(run.pos)
    setTimeout(() => {
      if (world.run === run && highlight === id) highlight = ''
    }, 850)
  }
  connect(run, () => world.run === run)
  screen('intro')
  setTimeout(() => {
    if (world.run === run && panel === 'intro') screen('playing')
  }, 1800)
}
function menu() {
  return `<section class="home"><div class="brand"><h1><span>ROOM</span> <b>404</b></h1><h2>Who Took My Stuff?</h2></div>
  <nav>${button('play', `${sym('play')}${ready ? 'Play' : 'Loading…'}`, 'primary')}${button('modes', sym('modes') + 'Game modes')}${button('help', sym('help') + 'How to play')}</nav>
  <div class="best">${sym('trophy')} Best score <strong>${Math.max(...modes.map(score))}</strong></div></section>
  <div class="tools">${button('mute', sym(prefs.mute ? 'mute' : 'sound') + '<span>Sound</span>', 'round')}${button('settings', sym('settings') + '<span>Settings</span>', 'round')}</div>`
}
function modal(title: string, body: string) {
  return `<div class="shade"><article>${button('back', sym('back') + '<span>Close</span>', 'close round')}<h2>${title}</h2>${body}</article></div>`
}
const art = (name: string) => `<i class="item ${highlight === name ? 'pop' : ''}">${icon(name)}</i>`
function contents() {
  const run = world.run
  if (panel === 'menu') return menu()
  if (panel === 'modes')
    return modal(
      'Game modes',
      modes
        .map((m, i) =>
          button(
            'mode' + i,
            `<b>${m}</b><small>${['Five minutes. Three or four missing things.', 'Faster roommates, four items, 1.5× points.', 'Today’s shared setup. Resets at midnight IST.'][i]}</small><em>Best ${score(m)}</em>`,
            'mode',
          ),
        )
        .join(''),
    )
  if (panel === 'help')
    return modal(
      'How to play',
      `<p>Everything is missing. Everyone is suspicious. Class starts in five minutes.</p>
    <p>Search the sparkles, trade with roommates and catch the Athlete. Pack everything, then take the exit at the right end of the corridor.</p>
    <dl><dt>WASD / arrows</dt><dd>Move</dd><dt>Shift</dt><dd>Sprint</dd><dt>E / Enter</dt><dd>Interact or confirm</dd><dt>Tab</dt><dd>Bag & live clues</dd><dt>Esc</dt><dd>Pause / back</dd></dl>${button('play', 'Play', 'primary')}`,
    )
  if (panel === 'settings' || panel === 'pause')
    return modal(
      run ? 'Paused' : 'Settings',
      `
    <label>Volume <input type="range" min="0" max="1" step=".05" value="${prefs.volume}"></label>
    ${button('mute', sym(prefs.mute ? 'mute' : 'sound') + (prefs.mute ? 'Unmute' : 'Mute'))}
    ${run ? button('back', 'Resume', 'primary') + button('restart', 'Restart') + button('menu', 'Main menu') : button('back', 'Done', 'primary')}`,
    )
  if (!run) return ''
  if (panel === 'intro')
    return `<div class="shade introcard"><h2>8:55 AM</h2><b>${mode}</b><p>${run.items.size} things missing. Five minutes till class!</p><small>Start with the backpack by your bed.</small></div>`
  if (panel === 'inventory')
    return modal(
      'Your backpack',
      `<p>${mode} · ${run.count} / ${run.items.size} recovered</p>` +
        [...run.items.keys()]
          .map((k) => `<div class="lead">${art(k)}<b>${k}</b><span>${run.clue(k)}</span></div>`)
          .join('') +
        [...run.extras]
          .map(
            (k) =>
              `<div class="lead">${art(k)}${k}<span>${k === 'Lost keys' ? 'Return to Warden' : 'Trade with Gamer'}</span></div>`,
          )
          .join('') +
        (run.lastDecision ? `<p class="decision">${run.lastDecision}</p>` : '') +
        `<p>${run.ready ? run.hint() : '404 · 405 · 406<br>Washroom · Common room · Warden<br>Exit at the right end of the corridor.'}</p>` +
        button('back', run.ready ? 'Head for the exit' : 'Keep looking', 'primary'),
    )
  if (panel === 'results')
    return modal(
      run.status === 'win' ? 'Made it to class!' : 'Marked absent!',
      `<p>${mode}</p>
    <div class="score">${run.score} pts</div>
    <dl><dt>Recovered</dt><dd>${run.count} / ${run.items.size}</dd><dt>Time used</dt><dd>${clock(300 - Math.floor(run.time))}</dd><dt>Time left</dt><dd>${clock(Math.floor(run.time))}</dd><dt>Best score</dt><dd>${best}</dd></dl>
    <small>250 per item + ${run.bonus} bonus · Win: 500 + 5/sec left${run.chaos ? ' · ×1.5' : ''}</small>
    ${button('restart', 'Play again', 'primary')}${button('menu', 'Main menu')}`,
    )
  const d = run.dialogue,
    near = run.nearest
  const action =
    near &&
    (isActor(near)
      ? 'Talk to ' + near
      : near === 'bell'
        ? 'Ring mess bell'
        : near === 'exit' || near === 'warden'
          ? sites[near].label
          : 'Search ' + sites[near].label)
  return `<div class="hud">
    <div class="top"><div class="timer ${run.time < 31 ? 'danger' : ''}">${sym('time')}${clock(Math.ceil(run.time))}</div><div class="location">${rooms[zone(run.pos)]}</div></div>
    <div class="tools">${button('bag', `${[...run.items].map(([k, v]) => `<span class="${v === 'you' ? 'packed' : ''}">${art(k)}</span>`).join('')}${[...run.extras].map(art).join('')}<kbd>Tab</kbd>`, 'bag')}${button('pause', sym('pause') + '<span>Pause</span>', 'round')}</div>
    ${action && !d ? `<div class="prompt"><kbd>E</kbd> ${action}</div>` : ''}
    ${!d ? `<div class="notice">${run.noticeTime > 0 ? run.message : run.hint()}</div>` : ''}
    <div class="director">${run.pending ? 'Directing…' : run.source}</div>
    ${d ? `<section class="dialog"><div class="portrait">${person(cast.indexOf(d.who) + 1)}</div><div><h3>${d.who}</h3><p>${d.text}</p><div class="choices">${d.choices.map((c, i) => button('choice' + i, c.title, i === selection ? 'primary' : '')).join('')}</div></div></section>` : ''}
  </div>`
}
function draw() {
  const r = world.run
  if (r && panel === 'playing' && r.status !== 'playing') {
    best = Math.max(r.score, score(mode))
    localStorage.setItem(r.scoreKey, String(best))
    screen('results')
    return
  }
  const id =
    r && panel === 'playing'
      ? [
          panel,
          r.status,
          r.source,
          r.pending,
          Math.ceil(r.time),
          r.nearest,
          zone(r.pos),
          r.noticeTime > 0 ? r.message : r.hint(),
          r.count,
          r.extras.size,
          r.dialogue?.who,
          selection,
          highlight,
        ].join('/')
      : panel + ready + prefs.mute
  if (previous === id) return
  previous = id
  const home = !r
  if (!ui.querySelector('.front') || home !== !!ui.querySelector('.backdrop'))
    ui.innerHTML = (home ? backdrop : '') + '<div class="front"></div>'
  ui.querySelector('.front')!.innerHTML = contents()
}
function act(id: string) {
  unlock()
  const r = world.run
  if (id === 'mute') {
    prefs.mute = !prefs.mute
    localStorage.setItem('404:mute', String(prefs.mute))
    sound('notify')
    draw()
    return
  }
  if (id === 'play') {
    mode = modes[0]
    start()
    return
  }
  if (id === 'restart') {
    start()
    return
  }
  if (id.startsWith('mode') && id !== 'modes') {
    mode = modes[Number(id.at(-1))]
    start()
    return
  }
  if (id === 'back' || id === 'menu') {
    screen(id === 'menu' || !r || panel === 'results' ? 'menu' : 'playing')
    return
  }
  if (id.startsWith('choice')) {
    r?.dialogue?.choices[Number(id.at(-1))]?.do()
    selection = 0
    draw()
    return
  }
  if (id === 'bag') screen('inventory')
  else screen(id as Panel)
}
ui.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLButtonElement>('button')
  if (el?.dataset.action) act(el.dataset.action)
})
ui.addEventListener('input', (e) => {
  prefs.volume = Number((e.target as HTMLInputElement).value)
  localStorage.setItem('404:volume', String(prefs.volume))
})
window.addEventListener('keydown', (e) => {
  const r = world.run,
    code = e.code
  if ((code === 'Tab' && r) || (code === 'Enter' && panel === 'playing')) e.preventDefault()
  if (e.repeat) return
  unlock()
  if (code === 'Escape') {
    if (panel === 'playing' && r?.dialogue) {
      r.dialogue = undefined
      selection = 0
      draw()
      return
    }
    if (panel !== 'menu') act(panel === 'playing' ? 'pause' : 'back')
    return
  }
  if (code === 'Tab' && r && !r.dialogue && ['inventory', 'playing'].includes(panel)) {
    act(panel === 'playing' ? 'bag' : 'back')
    return
  }
  if (code === 'Enter' && document.activeElement?.tagName === 'BUTTON' && panel !== 'playing') return
  if (code === 'Enter' && panel === 'menu') {
    act('play')
    return
  }
  if (code === 'Enter' && panel === 'intro') {
    screen('playing')
    return
  }
  if (code === 'Enter' && panel === 'results') {
    start()
    return
  }
  if (panel !== 'playing' || !r) return
  if (r.dialogue) {
    const n = r.dialogue.choices.length
    if (['KeyA', 'ArrowLeft', 'ArrowUp', 'KeyW'].includes(code)) selection = (selection + n - 1) % n
    if (['KeyD', 'ArrowRight', 'ArrowDown', 'KeyS'].includes(code)) selection = (selection + 1) % n
    if (code === 'Enter' || code === 'KeyE') act('choice' + selection)
  } else if (code === 'KeyE' || code === 'Enter') {
    selection = 0
    r.interact()
  }
  draw()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && panel === 'playing') screen('pause')
})
world.onReady = () => {
  ready = true
  draw()
}
world.onFrame = () => {
  if (panel === 'playing') draw()
}
screen('menu')
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  scale: { mode: Phaser.Scale.RESIZE },
  scene: world,
  backgroundColor: '#291e28',
  audio: { noAudio: true },
  banner: false,
})
if (import.meta.env.DEV) Object.assign(window, { game, world })
