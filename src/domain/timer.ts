import type { ActiveTimer, Target } from './types'

export type TimerPhase = 'running' | 'paused' | 'finished'

export function startTimer(target: Target, label: string, durationMs: number, now: number): ActiveTimer {
  return {
    target,
    label,
    sessionStartedAt: now,
    segmentStartedAt: now,
    segmentDurationMs: durationMs,
    pausedMs: 0,
    priorActiveMs: 0,
    stoppedEarly: false,
  }
}

/** Active time in the current segment, never more than its length. */
export function segmentElapsedMs(t: ActiveTimer, now: number): number {
  const end = t.pausedAt ?? now
  const elapsed = end - t.segmentStartedAt - t.pausedMs
  return Math.min(Math.max(0, elapsed), t.segmentDurationMs)
}

export function remainingMs(t: ActiveTimer, now: number): number {
  return t.segmentDurationMs - segmentElapsedMs(t, now)
}

/** Active cleaning time of the whole session (all segments). */
export function totalActiveMs(t: ActiveTimer, now: number): number {
  return t.priorActiveMs + segmentElapsedMs(t, now)
}

export function timerPhase(t: ActiveTimer, now: number): TimerPhase {
  if (t.stoppedEarly || remainingMs(t, now) <= 0) return 'finished'
  return t.pausedAt !== undefined ? 'paused' : 'running'
}

/** Moment the current segment runs out if nothing changes (meaningful while running). */
export function segmentEndsAt(t: ActiveTimer): number {
  return t.segmentStartedAt + t.pausedMs + t.segmentDurationMs
}

export function pauseTimer(t: ActiveTimer, now: number): ActiveTimer {
  if (timerPhase(t, now) !== 'running') return t
  return { ...t, pausedAt: now }
}

export function resumeTimer(t: ActiveTimer, now: number): ActiveTimer {
  if (t.pausedAt === undefined || t.stoppedEarly) return t
  return { ...t, pausedMs: t.pausedMs + Math.max(0, now - t.pausedAt), pausedAt: undefined }
}

/** «Закончить раньше»: freeze the time spent so far. */
export function stopEarly(t: ActiveTimer, now: number): ActiveTimer {
  if (timerPhase(t, now) === 'finished') return t
  return { ...t, pausedAt: t.pausedAt ?? now, stoppedEarly: true }
}

/** «Ещё N минут»: keep the session, start a new segment. */
export function extendTimer(t: ActiveTimer, now: number, extraMs: number): ActiveTimer {
  return {
    ...t,
    priorActiveMs: totalActiveMs(t, now),
    segmentStartedAt: now,
    segmentDurationMs: extraMs,
    pausedAt: undefined,
    pausedMs: 0,
    stoppedEarly: false,
  }
}

/** "29:05" style countdown text; rounds up so the display never shows 00:00 while running. */
export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}
