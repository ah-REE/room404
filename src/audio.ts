import type { Cue } from './run'
export const prefs = {
  volume: Number(localStorage.getItem('404:volume') ?? 0.4),
  mute: localStorage.getItem('404:mute') === 'true',
  music: localStorage.getItem('404:music') !== 'false',
}
let audio: AudioContext | undefined
export function unlock() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}
const notes: Record<Cue, number[]> = {
  step: [95],
  door: [155, 240],
  pickup: [587, 880, 1175],
  notify: [660, 830],
  tick: [480],
  talk: [390, 535],
  dash: [660, 290],
  throw: [342, 262],
  parry: [784, 1175, 1568],
  bonk: [154, 105, 78],
  whistle: [1510, 1860, 1600],
  windup: [396, 528, 792],
  win: [523, 659, 784, 1047, 988, 1175, 1568],
  fail: [415, 370, 330, 247, 165],
}

// An eight-bar, swung bass and pluck loop. Schedule just ahead of the next
// frame so a pause, a duel or a chase changes the music on the next beat.
const roots = [38, 38, 43, 45, 38, 41, 43, 45]
const melody = [
  [74, 0, 69, 72, 0, 65, 67, 69],
  [0, 65, 62, 0, 0, 0, 57, 60],
  [62, 0, 67, 0, 70, 69, 67, 0],
  [64, 0, 0, 69, 0, 67, 64, 61],
  [62, 0, 65, 69, 0, 74, 0, 72],
  [69, 0, 65, 0, 60, 0, 0, 0],
  [67, 70, 0, 74, 0, 72, 70, 67],
  [69, 0, 0, 64, 67, 0, 64, 61],
]
let beat = 0,
  nextBeat = 0
export function music(chase: boolean, duel: boolean) {
  if (!audio || audio.state !== 'running' || prefs.mute || !prefs.music || !prefs.volume) return
  const ctx = audio
  if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime
  if (nextBeat > ctx.currentTime + 0.06) return
  const t = nextBeat,
    bar = Math.floor(beat / 8),
    step = beat % 8
  const tone = (
    note: number,
    volume: number,
    duration: number,
    type: OscillatorType = 'triangle',
    end?: number,
  ) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(440 * 2 ** ((note - 69) / 12), t)
    if (end) osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume * prefs.volume, t + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + duration)
  }
  if (step === 0 || step === 4 || (chase && step === 3)) tone(50, 0.17, 0.17, 'sine', 42)
  if (step === 2 || step === 6) tone(77, 0.065, 0.1, 'triangle', 123)
  const root = roots[bar]
  if ([0, 3, 4, 6].includes(step)) tone(root + (step === 3 ? 7 : step === 6 ? 12 : 0), 0.15, 0.32)
  if (chase && step % 2) tone(root + 24, 0.034, 0.13, 'square')
  const note = melody[bar][step]
  if (note && !duel) tone(note, 0.072, 0.28)
  beat = (beat + 1) % 64
  nextBeat += (chase ? 0.184 : 0.23) * (step % 2 ? 0.9 : 1.1)
}
export function sound(cue: Cue) {
  if (!audio || prefs.mute) return
  const ctx = audio,
    foot = cue === 'step',
    long = cue === 'win' || cue === 'fail'
  notes[cue].forEach((hz, i) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + i * (long ? 0.134 : 0.066),
      d = foot ? 0.072 : long ? 0.36 : 0.17
    o.type = foot || cue === 'door' ? 'sine' : 'triangle'
    o.frequency.setValueAtTime(hz, t)
    if (foot || cue === 'door' || cue === 'dash' || cue === 'bonk' || cue === 'throw')
      o.frequency.exponentialRampToValueAtTime(43, t + d)
    g.gain.setValueAtTime(0.001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, prefs.volume * (foot ? 0.09 : 0.26)), t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + d + 0.01)
  })
}
