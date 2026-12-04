import { ArrowRight, Leaf, Sprout } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SPIN_MS, SPIN_MS_REDUCED, SPIN_TICK_MIN_GAP_MS, WHEEL_RESIZE_MS } from '../config/app'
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
import { useFlip } from '../hooks/useFlip'
import { prefersReducedMotion } from '../lib/motion'
import { playChime, playSpinTicks, stopSpinTicks, unlockAudio } from '../lib/sound'
import { vibrate } from '../lib/vibrate'
import { update, useAppState } from '../state/store'
import { ResultCard } from './ResultCard'
import { RevealFlyer } from './RevealFlyer'
import { flickPointer } from './pointerFlick'
import { Wheel } from './Wheel'

/** reveal: the wheel has stopped and the winning label flies out to a close-up, before the card. */
type Phase = 'idle' | 'spinning' | 'reveal' | 'result'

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
  /** The flying label is on screen (from the close-up until it lands on the card's title). */
  const [flying, setFlying] = useState(false)
  const [result, setResult] = useState<SpinResult | null>(null)
  const [resultKey, setResultKey] = useState<string | undefined>()
  const [minutes, setMinutes] = useState(state.settings.durationMin)
  const phaseRef = useRef(phase)
  useEffect(() => {
    phaseRef.current = phase
  }, [phase])
  const wheelRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const compact = phase === 'result'
  useFlip(wheelRef, compact, WHEEL_RESIZE_MS)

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
    // The pegs passing the pointer: clicks (if sound is on) and the leaf's flicks, in step with the wheel.
    const pegs = spinTickTimes(segments, rotation, to, ms, SPIN_EASING.timeOf, SPIN_TICK_MIN_GAP_MS)
    if (soundOn) playSpinTicks(pegs)
    flickPointer(wheelRef.current, pegs, ms)
    setResult(picked)
    setResultKey(wheel[picked.index].key)
    setFlying(false)
    setPhase('spinning')
  }

  const endSpin = useCallback(() => {
    if (phaseRef.current !== 'spinning') return
    const reveal = !prefersReducedMotion()
    setFlying(reveal)
    setPhase(reveal ? 'reveal' : 'result')
    if (soundOn) playChime('result')
    if (vibrationOn) vibrate(40)
  }, [soundOn, vibrationOn])

  const showCard = useCallback(() => setPhase((p) => (p === 'reveal' ? 'result' : p)), [])
  const landed = useCallback(() => setFlying(false), [])

  // Fallback in case the browser skips the transition end event (e.g. app in background).
  useEffect(() => {
    if (phase !== 'spinning') return
    const id = window.setTimeout(endSpin, spinMs + 400)
    return () => window.clearTimeout(id)
  }, [phase, endSpin, spinMs])

  // A tap (or a key) during the close-up skips straight to the card.
  useEffect(() => {
    if (phase !== 'reveal') return
    const skip = () => {
      // The card appears under the finger: the click that ends this same tap must not press its buttons.
      const guard = (e: MouseEvent) => {
        if (e.target instanceof Element && e.target.closest('.result')) {
          e.preventDefault()
          e.stopPropagation()
        }
      }
      window.addEventListener('click', guard, { capture: true, once: true })
      window.setTimeout(() => window.removeEventListener('click', guard, { capture: true }), 800)
      setFlying(false)
      showCard()
    }
    window.addEventListener('pointerdown', skip)
    window.addEventListener('keydown', skip)
    return () => {
      window.removeEventListener('pointerdown', skip)
      window.removeEventListener('keydown', skip)
    }
  }, [phase, showCard])

  // Leaving the screen mid-spin silences the clicks still to come.
  useEffect(() => stopSpinTicks, [])

  const view = result ? describeTarget(state, result.target) : null
  const shown = phase === 'reveal' || phase === 'result'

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
        ref={wheelRef}
        entries={entries}
        rotation={rotation}
        durationMs={spinMs}
        spinning={phase === 'spinning'}
        compact={compact}
        winnerKey={shown ? resultKey : undefined}
        revealing={phase === 'reveal'}
        onSpinEnd={endSpin}
      />
      {phase === 'result' && result && view ? (
        <ResultCard
          view={view}
          titleRef={titleRef}
          minutes={minutes}
          onMinutes={setMinutes}
          onRespin={() => doSpin(resultKey)}
          onStart={() => {
            unlockAudio()
            update((s) => startCleaning(s, result.target, minutes, Date.now()))
            setPhase('idle')
            setFlying(false)
            setResult(null)
          }}
        />
      ) : (
        <button
          type="button"
          className="btn btn-primary spin-button"
          onClick={() => doSpin()}
          disabled={phase !== 'idle'}
        >
          {phase === 'idle' ? 'Крутить' : 'Крутится…'}
          <span className="btn-arrow" aria-hidden="true">
            <ArrowRight size={24} />
          </span>
        </button>
      )}
      {flying && shown && view && resultKey && (
        <RevealFlyer
          title={view.title}
          winnerKey={resultKey}
          wheel={wheelRef}
          target={phase === 'result' ? titleRef : null}
          onCloseUp={showCard}
          onLanded={landed}
        />
      )}
    </div>
  )
}
