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
        <defs>
          <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2eed3" />
            <stop offset="55%" stopColor="#bcd3a8" />
            <stop offset="100%" stopColor="#8ea47d" />
          </linearGradient>
        </defs>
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
