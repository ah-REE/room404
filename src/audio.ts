import type { Cue } from './run'
export const prefs = {
  volume: Number(localStorage.getItem('404:volume') ?? 0.4),
  mute: localStorage.getItem('404:mute') === 'true',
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
  win: [523, 659, 784, 1047, 988, 1175, 1568],
  fail: [415, 370, 330, 247, 165],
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
    if (foot || cue === 'door') o.frequency.exponentialRampToValueAtTime(43, t + d)
    g.gain.setValueAtTime(0.001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, prefs.volume * (foot ? 0.09 : 0.26)), t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + d)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + d + 0.01)
  })
}
