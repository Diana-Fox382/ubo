/**
 * Generated sounds (no audio files): clicks while the wheel spins, a short chime for the spin
 * result and a longer one at the end of the timer. Browsers only allow sound after a tap,
 * so `unlockAudio()` must be called from a button handler first.
 *
 * The end chime is also scheduled ahead of time on the audio clock: this gives it a
 * chance to play on time even when the screen is locked or the app is in the background.
 */

let ctx: AudioContext | null = null

interface ScheduledChime {
  /** Wall-clock end of the timer this chime belongs to. */
  endsAt: number
  /** Audio-clock time of the first note. */
  startTime: number
  nodes: OscillatorNode[]
}
let scheduled: ScheduledChime | null = null

type Kind = 'result' | 'end'

const NOTES: Record<Kind, number[]> = {
  // E5 → B5
  result: [659.25, 987.77],
  // C5 E5 G5 C6, twice
  end: [523.25, 659.25, 783.99, 1046.5, 0, 523.25, 659.25, 783.99, 1046.5],
}

export function unlockAudio(): void {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      ctx = new AC()
    }
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

function chimeAt(audio: AudioContext, startTime: number, kind: Kind): OscillatorNode[] {
  const nodes: OscillatorNode[] = []
  NOTES[kind].forEach((freq, i) => {
    if (freq === 0) return
    const t = startTime + i * 0.17
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.28, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.75)
    nodes.push(osc)
  })
  return nodes
}

export function playChime(kind: Kind): void {
  if (!ctx || ctx.state !== 'running') return
  chimeAt(ctx, ctx.currentTime + 0.01, kind)
}

/** Schedules the end chime for wall-clock time `endsAt` (ms), replacing an earlier schedule. */
export function scheduleEndChime(endsAt: number): void {
  cancelEndChime()
  scheduled = null
  if (!ctx || ctx.state !== 'running') return
  const delaySec = (endsAt - Date.now()) / 1000
  if (delaySec <= 0.05) return
  const startTime = ctx.currentTime + delaySec
  scheduled = { endsAt, startTime, nodes: chimeAt(ctx, startTime, 'end') }
}

/**
 * Cancels a chime that has not started yet (pause, stop, sound switched off).
 * A chime that is already playing is left alone and remembered, so it is not played twice.
 */
export function cancelEndChime(): void {
  if (!scheduled || !ctx) return
  if (scheduled.startTime <= ctx.currentTime) return
  for (const osc of scheduled.nodes) {
    try {
      osc.stop()
      osc.disconnect()
    } catch {
      // already stopped
    }
  }
  scheduled = null
}

/** True if the chime for this end time is playing, has played, or is still going to play. */
export function endChimeCovered(endsAt: number): boolean {
  return scheduled !== null && scheduled.endsAt === endsAt && ctx?.state === 'running'
}

// ---------- spin clicks ----------

let tickBuffer: AudioBuffer | null = null
let ticking: AudioBufferSourceNode[] = []
let tickOut: GainNode | null = null
/** Bumped by every stop, so a click schedule waiting for the audio to wake up can tell it is stale. */
let spinRun = 0

/** A short wooden «tok», like the flapper of a prize wheel (60 ms, generated once). */
function makeTick(audio: AudioContext): AudioBuffer {
  const rate = audio.sampleRate
  const buffer = audio.createBuffer(1, Math.round(rate * 0.06), rate)
  const data = buffer.getChannelData(0)
  let seed = 7
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    seed = (seed * 16807) % 2147483647
    const noise = (seed / 2147483647) * 2 - 1
    data[i] =
      0.55 * Math.exp(-t / 0.012) * Math.sin(2 * Math.PI * 1150 * t) +
      0.25 * Math.exp(-t / 0.006) * Math.sin(2 * Math.PI * 2650 * t) +
      0.2 * Math.exp(-t / 0.0025) * noise
  }
  return buffer
}

function scheduleTicks(audio: AudioContext, times: number[], lateMs: number): void {
  tickBuffer ??= makeTick(audio)
  // Measured in Chromium: the CSS spin starts about one frame after this call.
  const start = audio.currentTime + 0.01 - lateMs / 1000
  const out = audio.createGain()
  out.gain.value = 0.5
  out.connect(audio.destination)
  tickOut = out
  times.forEach((ms, i) => {
    const when = start + ms / 1000
    if (when < audio.currentTime) return
    // Clicks in the fast part are quieter, like a flapper with no time to spring back.
    const gap = i === 0 ? Infinity : ms - times[i - 1]
    const gain = audio.createGain()
    gain.gain.value = Math.min(1, Math.max(0.45, gap / 140))
    const src = audio.createBufferSource()
    src.buffer = tickBuffer
    src.playbackRate.value = 0.96 + Math.random() * 0.08
    src.connect(gain).connect(out)
    src.start(when)
    ticking.push(src)
  })
}

/**
 * Clicks at the given moments (ms from now), replacing earlier spin clicks. Right after the
 * first tap the audio may still be waking up: then the clicks start once it is running,
 * skipping the moments already gone.
 */
export function playSpinTicks(times: number[]): void {
  stopSpinTicks()
  const audio = ctx
  if (!audio || times.length === 0) return
  const run = spinRun
  const asked = performance.now()
  const go = () => {
    if (run === spinRun && audio.state === 'running') scheduleTicks(audio, times, performance.now() - asked)
  }
  if (audio.state === 'running') go()
  else audio.resume().then(go, () => {})
}

/** Silences spin clicks that have not played yet (e.g. the roulette screen was left). */
export function stopSpinTicks(): void {
  spinRun++
  for (const src of ticking) {
    try {
      src.stop()
      src.disconnect()
    } catch {
      // already finished
    }
  }
  ticking = []
  tickOut?.disconnect()
  tickOut = null
}

// ---------- bubble: the press sound of glass buttons ----------

/**
 * The owner's bubble (docs/design/glass-reference.html): a sine wave of 380–490 Hz, a little
 * different every time, rising 2.7 times in 70 ms; volume 0.18 in 6 ms, 0.09 by 50 ms,
 * silent by 160 ms.
 */
export function bubbleAt(audio: BaseAudioContext, when: number, random: () => number = Math.random): void {
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  const base = 380 + random() * 110
  osc.type = 'sine'
  osc.frequency.setValueAtTime(base, when)
  osc.frequency.exponentialRampToValueAtTime(base * 2.7, when + 0.07)
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(0.18, when + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.09, when + 0.05)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.16)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(when)
  osc.stop(when + 0.18)
}

/** A bubble asked for while the audio was not running yet (the first touch on an iPhone). */
let pendingBubble = false

function flushBubble(): void {
  if (pendingBubble && ctx && ctx.state === 'running') {
    pendingBubble = false
    bubbleAt(ctx, ctx.currentTime)
  }
}

/** The bubble, right now; if the audio is still asleep, as soon as it wakes up. */
export function playBubble(): void {
  unlockAudio()
  const audio = ctx
  if (!audio) return
  if (audio.state === 'running') {
    bubbleAt(audio, audio.currentTime)
  } else {
    pendingBubble = true
    audio.resume().then(flushBubble, () => {})
  }
}

/**
 * For a `pointerup` listener on the document (capture). An iPhone lets sound start only once
 * the finger is lifted: the first press's bubble waits for this, later ones play at once.
 */
export function resumeOnRelease(): void {
  if (ctx && ctx.state !== 'running') ctx.resume().then(flushBubble, () => {})
  else flushBubble()
}
