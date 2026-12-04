import { useEffect, useRef } from 'react'
import { END_SOUND_GRACE_MS, EXTRA_MINUTES } from '../config/app'
import {
  extendCleaning,
  finishCleaning,
  pauseCleaning,
  resumeCleaning,
  stopCleaningEarly,
} from '../domain/actions'
import { describeTarget, targetLabel } from '../domain/roulette'
import {
  formatCountdown,
  remainingMs,
  segmentElapsedMs,
  segmentEndsAt,
  timerPhase,
  totalActiveMs,
} from '../domain/timer'
import type { ActiveTimer, SessionOutcome } from '../domain/types'
import { useNow } from '../hooks/useNow'
import { useWakeLock } from '../hooks/useWakeLock'
import { cancelEndChime, endChimeCovered, playChime, scheduleEndChime, unlockAudio } from '../lib/sound'
import { END_VIBRATION, vibrate } from '../lib/vibrate'
import { update, useAppState } from '../state/store'
import { ProgressRing } from './ProgressRing'

interface Props {
  timer: ActiveTimer
  onFinished: (outcome: SessionOutcome, activeMs: number, isTask: boolean) => void
}

/** The running cleaning: countdown, then «Готово / Ещё 5 минут / Хватит на сегодня». */
export function ActiveSession({ timer, onFinished }: Props) {
  const state = useAppState()
  const { soundOn, vibrationOn, keepScreenOn } = state.settings
  const now = useNow(250)
  const phase = timerPhase(timer, now)
  const endsAt = segmentEndsAt(timer)
  const view = describeTarget(state, timer.target)

  useWakeLock(keepScreenOn && phase === 'running')

  // Best effort for a locked screen: put the end chime on the audio clock in advance.
  const running = phase === 'running'
  useEffect(() => {
    if (!running || !soundOn) return
    scheduleEndChime(endsAt)
    return () => cancelEndChime()
  }, [running, soundOn, endsAt])

  // Signal at the end — but not if it ended long ago while the app was asleep.
  const prevPhase = useRef(phase)
  useEffect(() => {
    const was = prevPhase.current
    prevPhase.current = phase
    if (was !== 'running' || phase !== 'finished' || timer.stoppedEarly) return
    if (Date.now() - endsAt > END_SOUND_GRACE_MS) return
    if (soundOn && !endChimeCovered(endsAt)) playChime('end')
    if (vibrationOn) vibrate(END_VIBRATION)
  }, [phase, endsAt, soundOn, vibrationOn, timer.stoppedEarly])

  const title = view?.title ?? timer.label
  const finish = (outcome: SessionOutcome) => {
    const at = Date.now()
    const activeMs = totalActiveMs(timer, at)
    update((s) => finishCleaning(s, outcome, at))
    onFinished(outcome, activeMs, timer.target.kind === 'task')
  }

  if (phase === 'finished') {
    const activeMin = Math.max(0, Math.round(totalActiveMs(timer, now) / 60_000))
    return (
      <section className="session finish">
        <p className="finish-emoji" aria-hidden="true">
          {timer.stoppedEarly ? '🙌' : '🎉'}
        </p>
        <h2 className="session-title">{timer.stoppedEarly ? 'Хорошая работа!' : 'Время вышло!'}</h2>
        <p className="session-target">{view ? targetLabel(view) : timer.label}</p>
        <p className="finish-minutes">
          Засчитано: <strong>{activeMin < 1 ? 'меньше минуты' : `${activeMin} мин`}</strong>
        </p>
        <button type="button" className="btn btn-primary btn-big" onClick={() => finish('done')}>
          ✓ Готово
        </button>
        {timer.target.kind === 'task' && <p className="note small">задача уйдёт в «Сделанные»</p>}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            unlockAudio()
            update((s) => extendCleaning(s, Date.now()))
          }}
        >
          ⏱️ Ещё {EXTRA_MINUTES} минут
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => finish('enough')}>
          Хватит на сегодня
        </button>
      </section>
    )
  }

  const paused = phase === 'paused'
  return (
    <section className="session">
      <p className="eyebrow">{view?.isTask ? '✏️ Моя задача' : (view?.room ?? 'Уборка')}</p>
      <h2 className="session-title">{title}</h2>
      {view?.part && <p className="result-part">→ {view.part}</p>}
      {view?.hint && <p className="result-hint">💡 {view.hint}</p>}

      <ProgressRing
        fraction={segmentElapsedMs(timer, now) / timer.segmentDurationMs}
        text={formatCountdown(remainingMs(timer, now))}
        paused={paused}
      />

      <div className="row">
        {paused ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              unlockAudio()
              update((s) => resumeCleaning(s, Date.now()))
            }}
          >
            ▶️ Продолжить
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={() => update((s) => pauseCleaning(s, Date.now()))}>
            ⏸️ Пауза
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => update((s) => stopCleaningEarly(s, Date.now()))}>
          Закончить раньше
        </button>
      </div>
      {keepScreenOn && !paused && 'wakeLock' in navigator && (
        <p className="note small">Экран не погаснет, пока идёт таймер</p>
      )}
    </section>
  )
}
