import { describe, expect, it } from 'vitest'
import { MINUTE_MS } from '../config/app'
import {
  extendTimer,
  formatCountdown,
  pauseTimer,
  remainingMs,
  resumeTimer,
  segmentEndsAt,
  startTimer,
  stopEarly,
  timerPhase,
  totalActiveMs,
} from './timer'

const T0 = Date.UTC(2026, 11, 4, 12, 0)
const target = { kind: 'zone', zoneId: 'z' } as const

describe('timer', () => {
  const t = startTimer(target, 'Кровать', 30 * MINUTE_MS, T0)

  it('counts down from timestamps, whatever happens to the screen', () => {
    expect(remainingMs(t, T0)).toBe(30 * MINUTE_MS)
    // e.g. the phone was locked for 12 minutes: no ticks needed
    expect(remainingMs(t, T0 + 12 * MINUTE_MS)).toBe(18 * MINUTE_MS)
    expect(timerPhase(t, T0 + 12 * MINUTE_MS)).toBe('running')
  })

  it('finishes at the end and does not count the time after the signal', () => {
    const later = T0 + 45 * MINUTE_MS
    expect(timerPhase(t, later)).toBe('finished')
    expect(remainingMs(t, later)).toBe(0)
    expect(totalActiveMs(t, later)).toBe(30 * MINUTE_MS)
    expect(segmentEndsAt(t)).toBe(T0 + 30 * MINUTE_MS)
  })

  it('pause freezes the countdown; resume continues it', () => {
    const paused = pauseTimer(t, T0 + 5 * MINUTE_MS)
    expect(timerPhase(paused, T0 + 20 * MINUTE_MS)).toBe('paused')
    expect(remainingMs(paused, T0 + 20 * MINUTE_MS)).toBe(25 * MINUTE_MS)
    const resumed = resumeTimer(paused, T0 + 20 * MINUTE_MS)
    expect(remainingMs(resumed, T0 + 21 * MINUTE_MS)).toBe(24 * MINUTE_MS)
    expect(segmentEndsAt(resumed)).toBe(T0 + 45 * MINUTE_MS)
    expect(totalActiveMs(resumed, T0 + 21 * MINUTE_MS)).toBe(6 * MINUTE_MS)
  })

  it('pause/resume are no-ops in the wrong phase', () => {
    expect(resumeTimer(t, T0 + MINUTE_MS)).toBe(t)
    const done = T0 + 31 * MINUTE_MS
    expect(pauseTimer(t, done)).toBe(t)
  })

  it('stopping early keeps the minutes actually spent', () => {
    const stopped = stopEarly(t, T0 + 7 * MINUTE_MS)
    expect(timerPhase(stopped, T0 + 8 * MINUTE_MS)).toBe('finished')
    expect(totalActiveMs(stopped, T0 + 60 * MINUTE_MS)).toBe(7 * MINUTE_MS)
    expect(resumeTimer(stopped, T0 + 9 * MINUTE_MS)).toBe(stopped)
  })

  it('«Ещё 5 минут» adds a new segment and keeps the earlier time', () => {
    const finishedAt = T0 + 32 * MINUTE_MS
    const more = extendTimer(t, finishedAt, 5 * MINUTE_MS)
    expect(timerPhase(more, finishedAt + MINUTE_MS)).toBe('running')
    expect(remainingMs(more, finishedAt + MINUTE_MS)).toBe(4 * MINUTE_MS)
    expect(totalActiveMs(more, finishedAt + 10 * MINUTE_MS)).toBe(35 * MINUTE_MS)
    expect(more.sessionStartedAt).toBe(T0)
  })

  it('formats the countdown, rounding seconds up', () => {
    expect(formatCountdown(30 * MINUTE_MS)).toBe('30:00')
    expect(formatCountdown(61_001)).toBe('01:02')
    expect(formatCountdown(1)).toBe('00:01')
    expect(formatCountdown(0)).toBe('00:00')
    expect(formatCountdown(-5)).toBe('00:00')
  })
})
