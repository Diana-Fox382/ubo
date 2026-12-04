/**
 * Generated sounds (no audio files): a short chime for the spin result and a longer one
 * at the end of the timer. Browsers only allow sound after a tap, so `unlockAudio()`
 * must be called from a button handler first.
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
