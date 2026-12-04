import { ArrowRight, Leaf, Sprout } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { startCleaning } from '../domain/actions'
import {
  buildWheel,
  describeTarget,
  landingRotation,
  segmentAngles,
  spin,
  type SpinResult,
} from '../domain/roulette'
import { playChime, unlockAudio } from '../lib/sound'
import { vibrate } from '../lib/vibrate'
import { update, useAppState } from '../state/store'
import { ResultCard } from './ResultCard'
import { Wheel } from './Wheel'

type Phase = 'idle' | 'spinning' | 'result'

const SPIN_MS = 3800
const SPIN_MS_REDUCED = 600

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
    setWheelTime(now)
    setRotation((r) => landingRotation(r, segments[picked.index]))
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
    const id = window.setTimeout(endSpin, (prefersReducedMotion() ? SPIN_MS_REDUCED : SPIN_MS) + 400)
    return () => window.clearTimeout(id)
  }, [phase, endSpin])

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
