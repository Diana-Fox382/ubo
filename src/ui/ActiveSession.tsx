import { Check, Pause, PartyPopper, Pencil, Play, Sparkles, Timer } from 'lucide-react'
import { EXTRA_MINUTES } from '../config/app'
import {
  extendCleaning,
  finishCleaning,
  pauseCleaning,
  resumeCleaning,
  stopCleaningEarly,
} from '../domain/actions'
import { describeTarget, targetLabel } from '../domain/roulette'
import { formatCountdown, remainingMs, segmentElapsedMs, timerPhase, totalActiveMs } from '../domain/timer'
import type { ActiveTimer, SessionOutcome } from '../domain/types'
import { useNow } from '../hooks/useNow'
import { unlockAudio } from '../lib/sound'
import { update, useAppState } from '../state/store'
import { ProgressRing } from './ProgressRing'

interface Props {
  timer: ActiveTimer
  onFinished: (outcome: SessionOutcome, activeMs: number, isTask: boolean) => void
}

/**
 * The running cleaning on screen: countdown, then «Готово / Ещё 5 минут / Хватит на сегодня».
 * Sound, vibration and the screen lock are handled by TimerEngine, whatever tab is open.
 */
export function ActiveSession({ timer, onFinished }: Props) {
  const state = useAppState()
  const { keepScreenOn } = state.settings
  const now = useNow(250)
  const phase = timerPhase(timer, now)
  const view = describeTarget(state, timer.target)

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
        <div className="finish-icon glass" aria-hidden="true">
          {timer.stoppedEarly ? <Sparkles size={38} strokeWidth={1.6} /> : <PartyPopper size={38} strokeWidth={1.6} />}
        </div>
        <h2 className="session-title">{timer.stoppedEarly ? 'Хорошая работа!' : 'Время вышло!'}</h2>
        <p className="session-target">{view ? targetLabel(view) : timer.label}</p>
        <p className="finish-minutes">
          Засчитано: <strong>{activeMin < 1 ? 'меньше минуты' : `${activeMin} мин`}</strong>
        </p>
        <button type="button" className="btn btn-primary btn-big" onClick={() => finish('done')}>
          <Check size={22} aria-hidden="true" /> Готово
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
          <Timer size={20} aria-hidden="true" /> Ещё {EXTRA_MINUTES} минут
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
      <p className="eyebrow">
        {view?.isTask ? (
          <>
            <Pencil size={14} aria-hidden="true" /> Моя задача
          </>
        ) : (
          (view?.room ?? 'Уборка')
        )}
      </p>
      <h2 className="session-title">{title}</h2>
      {view?.part && <p className="result-part">→ {view.part}</p>}
      {view?.hint && <p className="result-hint">{view.hint}</p>}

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
            <Play size={20} aria-hidden="true" /> Продолжить
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={() => update((s) => pauseCleaning(s, Date.now()))}>
            <Pause size={20} aria-hidden="true" /> Пауза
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
