import { ArrowRight, Dices, Lightbulb, Pencil } from 'lucide-react'
import type { Ref } from 'react'
import { DURATION_OPTIONS_MIN } from '../config/app'
import type { TargetView } from '../domain/roulette'

interface Props {
  view: TargetView
  /** The title, for the label flying in from the wheel to land on. */
  titleRef?: Ref<HTMLHeadingElement>
  minutes: number
  onMinutes: (m: number) => void
  onStart: () => void
  onRespin: () => void
}

export function ResultCard({ view, titleRef, minutes, onMinutes, onStart, onRespin }: Props) {
  return (
    <section className="card result" aria-live="polite">
      <p className="eyebrow">
        {view.isTask ? (
          <>
            <Pencil size={14} aria-hidden="true" /> Моя задача
          </>
        ) : (
          (view.room ?? 'Зона')
        )}
      </p>
      <h2 ref={titleRef} className="result-title">
        {view.title}
      </h2>
      {view.part && <p className="result-part">→ {view.part}</p>}
      {view.hint && (
        <p className="result-hint">
          <Lightbulb size={16} aria-hidden="true" /> {view.hint}
        </p>
      )}

      <div className="chips" role="radiogroup" aria-label="Сколько минут">
        {DURATION_OPTIONS_MIN.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={m === minutes}
            className={`chip${m === minutes ? ' is-on' : ''}`}
            onClick={() => onMinutes(m)}
          >
            {m} мин
          </button>
        ))}
      </div>

      <button type="button" className="btn btn-primary btn-big" onClick={onStart}>
        Поехали!
        <span className="btn-arrow" aria-hidden="true">
          <ArrowRight size={20} />
        </span>
      </button>
      <button type="button" className="btn btn-ghost" onClick={onRespin}>
        <Dices size={20} aria-hidden="true" /> Перекрутить
      </button>
    </section>
  )
}
