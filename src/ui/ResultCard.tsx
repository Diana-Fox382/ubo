import { DURATION_OPTIONS_MIN } from '../config/app'
import type { TargetView } from '../domain/roulette'

interface Props {
  view: TargetView
  minutes: number
  onMinutes: (m: number) => void
  onStart: () => void
  onRespin: () => void
}

export function ResultCard({ view, minutes, onMinutes, onStart, onRespin }: Props) {
  return (
    <section className="card result" aria-live="polite">
      <p className="eyebrow">{view.isTask ? '✏️ Моя задача' : (view.room ?? 'Зона')}</p>
      <h2 className="result-title">{view.title}</h2>
      {view.part && <p className="result-part">→ {view.part}</p>}
      {view.hint && <p className="result-hint">💡 {view.hint}</p>}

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
      </button>
      <button type="button" className="btn btn-ghost" onClick={onRespin}>
        🎲 Перекрутить
      </button>
    </section>
  )
}
