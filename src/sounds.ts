import type { SoundEvent } from './core/engine'

/**
 * Sounds are synthesized with the Web Audio API, so the app ships no audio files to license.
 * A brand can replace them with recordings (see brand/README.md). Volume is set on the TV.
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

interface Out {
  ctx: AudioContext
  out: AudioNode
}

interface Tone {
  freq: number
  type?: OscillatorType
  start: number
  duration: number
  gain: number
  attack?: number
}

function tone({ ctx: audioCtx, out }: Out, t: Tone) {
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
function gong(a: Out, start: number) {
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

/** Boxing bell: three quick strikes of a bright, inharmonic bell. */
function bell(a: Out, start: number) {
  const partials: [number, number, number][] = [
    [1, 0.3, 0.9],
    [2.76, 0.16, 0.6],
    [5.4, 0.08, 0.35]
  ]
  for (let strike = 0; strike < 3; strike++) {
    for (const [ratio, gain, duration] of partials) {
      tone(a, { freq: 880 * ratio, start: start + strike * 0.28, duration, gain, attack: 0.003 })
    }
  }
}

type Recorded = 'roundStart' | 'roundEnd'

const recordings: Partial<Record<Recorded, AudioBuffer>> = {}

/** Decodes the brand's recordings in the background; until they are ready, sounds are synthesized. */
export function loadRecordings(urls: Record<Recorded, string | null>): void {
  const a = audio()
  if (!a) return
  for (const [name, url] of Object.entries(urls) as [Recorded, string | null][]) {
    if (!url) continue
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => a.ctx.decodeAudioData(data))
      .then((buffer) => {
        recordings[name] = buffer
      })
      .catch(() => {}) // keep the synthesized sound
  }
}

/** Plays the recording for `name`, or the synthesized fallback. */
function play(a: Out, name: Recorded, start: number, fallback: () => void) {
  const buffer = recordings[name]
  if (!buffer) {
    fallback()
    return
  }
  const source = a.ctx.createBufferSource()
  source.buffer = buffer
  source.connect(a.out)
  source.start(a.ctx.currentTime + start)
}

const beep = (a: Out, start: number, freq: number) =>
  tone(a, { freq, start, duration: 0.16, gain: 0.45 })

/** Seconds from now, on the audio clock, to start a sound so it comes out at `heardAt`. */
function delayUntil(audioCtx: AudioContext, heardAt: number): number {
  // Maps what the speakers play right now to performance.now(), output latency included.
  const { contextTime = 0, performanceTime = 0 } = audioCtx.getOutputTimestamp?.() ?? {}
  const when =
    performanceTime > 0
      ? contextTime + (heardAt - performanceTime) / 1000
      : audioCtx.currentTime +
        (heardAt - performance.now()) / 1000 -
        (audioCtx.outputLatency || audioCtx.baseLatency || 0)
  return Math.max(0, when - audioCtx.currentTime)
}

/**
 * Plays `events` now, or so that they come out of the speakers at `heardAt` (a
 * performance.now() instant): scheduled ahead, they sound exactly when the digits change.
 * Returns a function that cancels them if they have not started yet.
 */
export function playEvents(events: SoundEvent[], heardAt?: number): () => void {
  const a = audio()
  if (!a || events.length === 0) return () => {}
  const at = heardAt === undefined ? 0 : delayUntil(a.ctx, heardAt)
  const startsAt = a.ctx.currentTime + at
  const bus = a.ctx.createGain()
  bus.connect(a.out)
  const out = { ctx: a.ctx, out: bus }
  const hasEnd = events.includes('roundEnd')
  for (const e of events) {
    switch (e) {
      case 'roundEnd':
        play(out, 'roundEnd', at, () => gong(out, at))
        break
      case 'roundStart': {
        const start = at + (hasEnd ? 1.4 : 0) // let the gong ring before the next round starts
        play(out, 'roundStart', start, () => bell(out, start))
        break
      }
      case 'countdown':
        beep(out, at, 660)
        break
      // no default
    }
  }
  return () => {
    if (a.ctx.currentTime < startsAt) bus.disconnect()
  }
}
