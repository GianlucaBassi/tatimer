import type { SoundEvent } from './core/engine'

/**
 * All sounds are synthesized with the Web Audio API: no audio files to license
 * or ship, and they work offline. Volume is controlled from the TV.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (!ctx) {
    try {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.9
      master.connect(ctx.destination)
    } catch {
      return null
    }
  }
  return master ? { ctx, out: master } : null
}

/** Browsers start audio suspended until a user gesture; every key press counts as one. */
export function unlockAudio(): void {
  const a = audio()
  if (a && a.ctx.state === 'suspended') void a.ctx.resume()
}

interface Tone {
  freq: number
  type?: OscillatorType
  start: number
  duration: number
  gain: number
  attack?: number
}

function tone({ ctx: audioCtx, out }: { ctx: AudioContext; out: AudioNode }, t: Tone) {
  const osc = audioCtx.createOscillator()
  const env = audioCtx.createGain()
  const t0 = audioCtx.currentTime + t.start
  osc.type = t.type ?? 'sine'
  osc.frequency.value = t.freq
  env.gain.setValueAtTime(0.0001, t0)
  env.gain.exponentialRampToValueAtTime(t.gain, t0 + (t.attack ?? 0.01))
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + t.duration)
  osc.connect(env).connect(out)
  osc.start(t0)
  osc.stop(t0 + t.duration + 0.05)
}

/** Gong: a few inharmonic partials with a long decay. */
function gong(start: number) {
  const a = audio()
  if (!a) return
  const base = 98
  const partials: [number, number, number][] = [
    [1, 0.5, 3.8],
    [2.01, 0.3, 3.0],
    [2.76, 0.22, 2.4],
    [3.92, 0.12, 1.8],
    [5.4, 0.08, 1.2]
  ]
  for (const [ratio, gain, duration] of partials) {
    tone(a, { freq: base * ratio, start, duration, gain, attack: 0.008 })
  }
}

/** Buzzer: two detuned square waves through a low-pass filter, like a gym horn. */
function buzzer(start: number) {
  const a = audio()
  if (!a) return
  const filter = a.ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 2200
  filter.connect(a.out)
  const t0 = a.ctx.currentTime + start
  for (const freq of [220, 277]) {
    const osc = a.ctx.createOscillator()
    const env = a.ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.linearRampToValueAtTime(0.16, t0 + 0.02)
    env.gain.setValueAtTime(0.16, t0 + 1.1)
    env.gain.linearRampToValueAtTime(0.0001, t0 + 1.3)
    osc.connect(env).connect(filter)
    osc.start(t0)
    osc.stop(t0 + 1.35)
  }
}

function beep(start: number, freq: number, duration = 0.16) {
  const a = audio()
  if (a) tone(a, { freq, start, duration, gain: 0.45 })
}

export function playEvents(events: SoundEvent[]): void {
  const hasEnd = events.includes('roundEnd')
  for (const e of events) {
    switch (e) {
      case 'roundEnd':
        buzzer(0)
        break
      case 'roundStart':
        gong(hasEnd ? 1.4 : 0) // let the buzzer finish before the next round's gong
        break
      case 'warning':
        beep(0, 880)
        beep(0.25, 880)
        break
      case 'countdown':
        beep(0, 660)
        break
      // no default
    }
  }
}
