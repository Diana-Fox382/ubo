import { ArrowRight, Leaf, Sprout } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SPIN_MS, SPIN_MS_REDUCED, SPIN_TICK_MIN_GAP_MS } from '../config/app'
import { startCleaning } from '../domain/actions'
import {
  SPIN_EASING,
  buildWheel,
  describeTarget,
  landingRotation,
  segmentAngles,
  spin,
  spinTickTimes,
  type SpinResult,
} from '../domain/roulette'
import { playChime, playSpinTicks, stopSpinTicks, unlockAudio } from '../lib/sound'
import { vibrate } from '../lib/vibrate'
import { update, useAppState } from '../state/store'
import { ResultCard } from './ResultCard'
import { Wheel } from './Wheel'

type Phase = 'idle' | 'spinning' | 'result'

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

interface Props {
  banner?: string
  onDismissBanner: () => void
}

/** Main screen: the wheel and one big button. */
export function Roulette({ banner, onDismissBanner }: Props) {
  const state = useAppState()
  const [wheelTime, setWheelTime] = useState(() => Date.now())
  const entries = useMemo(() => buildWheel(state, wheelTime), [state, wheelTime])
  const [rotation, setRotation] = useState(0)
  const [spinMs, setSpinMs] = useState(SPIN_MS)
  const [phase, setPhase] = useState<Phase>('idle')
  const [result, setResult] = useState<SpinResult | null>(null)
  const [resultKey, setResultKey] = useState<string | undefined>()
  const [minutes, setMinutes] = useState(state.settings.durationMin)
  const phaseRef = useRef(phase)
  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  const { soundOn, vibrationOn } = state.settings

  const doSpin = (excludeKey?: string) => {
    unlockAudio()
    onDismissBanner()
    const now = Date.now()
    const wheel = buildWheel(state, now)
    const picked = spin(state, now, Math.random, excludeKey)
    if (!picked) return
    const segments = segmentAngles(wheel.map((e) => e.weight))
    const ms = prefersReducedMotion() ? SPIN_MS_REDUCED : SPIN_MS
    const to = landingRotation(rotation, segments[picked.index])
    setWheelTime(now)
    setSpinMs(ms)
    setRotation(to)
    if (soundOn) playSpinTicks(spinTickTimes(segments, rotation, to, ms, SPIN_EASING.timeOf, SPIN_TICK_MIN_GAP_MS))
    setResult(picked)
    setResultKey(wheel[picked.index].key)
    setPhase('spinning')
  }

  const endSpin = useCallback(() => {
    if (phaseRef.current !== 'spinning') return
    setPhase('result')
    if (soundOn) playChime('result')
    if (vibrationOn) vibrate(40)
  }, [soundOn, vibrationOn])

  // Fallback in case the browser skips the transition end event (e.g. app in background).
  useEffect(() => {
    if (phase !== 'spinning') return
    const id = window.setTimeout(endSpin, spinMs + 400)
    return () => window.clearTimeout(id)
  }, [phase, endSpin, spinMs])

  // Leaving the screen mid-spin silences the clicks still to come.
  useEffect(() => stopSpinTicks, [])

  const view = result ? describeTarget(state, result.target) : null

  if (entries.length === 0) {
    return (
      <div className="home">
        <section className="card empty">
          <Sprout size={40} className="brand-icon" aria-hidden="true" />
          <h2 className="card-title">Крутить пока нечего</h2>
          <p className="note">Все зоны выключены и своих задач нет. Включи зоны во вкладке «Зоны» или добавь задачу.</p>
        </section>
      </div>
    )
  }

  return (
    <div className="home">
      {phase !== 'result' && (
        <header className="brand">
          <Leaf size={26} strokeWidth={1.5} className="brand-icon" aria-hidden="true" />
          <h1 className="brand-name">UBO</h1>
          <p className="eyebrow">уборка-рулетка</p>
        </header>
      )}
      {banner && (
        <button type="button" className="banner" onClick={onDismissBanner}>
          {banner}
        </button>
      )}
      <Wheel
        entries={entries}
        rotation={rotation}
        durationMs={spinMs}
        spinning={phase === 'spinning'}
        compact={phase === 'result'}
        onSpinEnd={endSpin}
      />
      {phase === 'result' && result && view ? (
        <ResultCard
          view={view}
          minutes={minutes}
          onMinutes={setMinutes}
          onRespin={() => doSpin(resultKey)}
          onStart={() => {
            unlockAudio()
            update((s) => startCleaning(s, result.target, minutes, Date.now()))
            setPhase('idle')
            setResult(null)
          }}
        />
      ) : (
        <button
          type="button"
          className="btn btn-primary spin-button"
          onClick={() => doSpin()}
          disabled={phase === 'spinning'}
        >
          {phase === 'spinning' ? 'Крутится…' : 'Крутить'}
          <span className="btn-arrow" aria-hidden="true">
            <ArrowRight size={24} />
          </span>
        </button>
      )}
    </div>
  )
}
