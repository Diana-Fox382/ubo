import { SPIN_EASING, segmentAngles, type WheelEntry } from '../domain/roulette'
import { inkFor } from '../lib/color'

/** Botanical tones, alternating light and dark so neighbours stay distinct. */
const COLORS = ['#c7dbb5', '#52705a', '#e4e9d4', '#3f5f4d', '#a9c49b', '#7a8f6e', '#d6c7a6', '#4d6e60']
const R = 96
/** Labels hang from the rim inwards, where segments are widest. */
const LABEL_AT = 89
const ONE_LINE_CHARS = 18
const MIN_LABEL_DEG = 7
const MIN_TWO_LINE_DEG = 15

function polar(deg: number, r: number): [number, number] {
  const rad = (deg * Math.PI) / 180
  return [r * Math.sin(rad), -r * Math.cos(rad)]
}

function slicePath(start: number, end: number): string {
  const [x0, y0] = polar(start, R)
  const [x1, y1] = polar(end, R)
  const large = end - start > 180 ? 1 : 0
  return `M0 0 L${x0.toFixed(3)} ${y0.toFixed(3)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(3)} ${y1.toFixed(3)} Z`
}

function cut(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** One or two lines that fit along the radius. */
function labelLines(text: string, spanDeg: number): string[] {
  if (text.length <= ONE_LINE_CHARS) return [text]
  if (spanDeg < MIN_TWO_LINE_DEG) return [cut(text, ONE_LINE_CHARS)]
  // Split at the space closest to the middle.
  const mid = text.length / 2
  let best = -1
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
  }
  if (best < 0) return [cut(text, ONE_LINE_CHARS)]
  return [cut(text.slice(0, best), ONE_LINE_CHARS), cut(text.slice(best + 1), ONE_LINE_CHARS)]
}

function colorFor(i: number, count: number): string {
  // Avoid the same colour on the first and last segments, which touch.
  const idx = i === count - 1 && count > 1 && i % COLORS.length === 0 ? 1 : i % COLORS.length
  return COLORS[idx]
}

interface Props {
  entries: WheelEntry[]
  /** Current rotation in degrees (clockwise); changing it animates the spin. */
  rotation: number
  /** Spin animation length; the click sound is timed to the same curve. */
  durationMs: number
  spinning: boolean
  compact: boolean
  onSpinEnd: () => void
}

export function Wheel({ entries, rotation, durationMs, spinning, compact, onSpinEnd }: Props) {
  const segments = segmentAngles(entries.map((e) => e.weight))
  return (
    <div className={`wheel${compact ? ' is-compact' : ''}`}>
      <div className="wheel-pointer" aria-hidden="true" />
      <svg
        className={`wheel-svg${spinning ? ' is-spinning' : ''}`}
        viewBox="-100 -100 200 200"
        style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${durationMs}ms ${SPIN_EASING.css}` }}
        onTransitionEnd={(e) => {
          if (e.propertyName === 'transform') onSpinEnd()
        }}
        role="img"
        aria-label="Колесо зон уборки"
      >
        <circle r="99.4" fill="rgb(214 236 220 / 0.08)" stroke="rgb(226 242 230 / 0.28)" strokeWidth="0.8" />
        {entries.length === 1 ? (
          <circle r={R} fill={COLORS[0]} />
        ) : (
          entries.map((entry, i) => (
            <path
              key={entry.key}
              d={slicePath(segments[i].start, segments[i].end)}
              fill={colorFor(i, entries.length)}
              stroke="#0f1d17"
              strokeWidth="0.7"
            />
          ))
        )}
        {entries.map((entry, i) => {
          const { start, end } = segments[i]
          const span = end - start
          if (span < MIN_LABEL_DEG) return null
          const mid = entries.length === 1 ? 90 : (start + end) / 2
          // Keep labels upright on screen at the current rotation.
          const screenMid = (((mid + rotation) % 360) + 360) % 360
          const flip = screenMid > 180
          const text = entry.target.kind === 'task' ? `✎ ${entry.label}` : entry.label
          const lines = labelLines(text, span)
          return (
            <g key={`label-${entry.key}`} transform={`rotate(${mid})`}>
              <text
                className="wheel-label"
                fill={inkFor(entries.length === 1 ? COLORS[0] : colorFor(i, entries.length))}
                x={0}
                y={-LABEL_AT}
                transform={`rotate(${flip ? 90 : -90} 0 ${-LABEL_AT})`}
                textAnchor={flip ? 'start' : 'end'}
                dominantBaseline="middle"
              >
                {lines.length === 1 ? (
                  lines[0]
                ) : (
                  <>
                    <tspan x={0} dy="-0.55em">
                      {lines[0]}
                    </tspan>
                    <tspan x={0} dy="1.1em">
                      {lines[1]}
                    </tspan>
                  </>
                )}
              </text>
            </g>
          )
        })}
        <circle r="15" fill="#13241d" stroke="rgb(226 242 230 / 0.3)" strokeWidth="0.8" />
        <circle r="6" fill="#bcd1aa" />
      </svg>
    </div>
  )
}
