interface Props {
  /** 0..1 of the current segment already done. */
  fraction: number
  text: string
  paused: boolean
}

const R = 88
const C = 2 * Math.PI * R

export function ProgressRing({ fraction, text, paused }: Props) {
  const clamped = Math.min(1, Math.max(0, fraction))
  return (
    <div className={`ring${paused ? ' is-paused' : ''}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle className="ring-track" cx="100" cy="100" r={R} />
        <circle
          className="ring-fill"
          cx="100"
          cy="100"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C * clamped}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div className="ring-text" role="timer" aria-live="off">
        {text}
        {paused && <span className="ring-sub">пауза</span>}
      </div>
    </div>
  )
}
