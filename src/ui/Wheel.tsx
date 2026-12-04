import { Leaf } from 'lucide-react'
import { useId, type Ref } from 'react'
import { WHEEL_DISC, WHEEL_INK, WHEEL_TINTS, tintIndex } from '../config/wheel'
import { SPIN_EASING, segmentAngles, wheelLabel, type WheelEntry } from '../domain/roulette'
import { rgba } from '../lib/color'
import { labelAngle, labelFlipped } from './revealGeometry'

/** Segments end inside a glass bezel; pegs on the bezel mark the borders between them. */
const R = 94
const BEZEL_R = 97
const BEZEL_W = 5.2
const PEG_R = 1.45
/** Labels hang from the bezel inwards, where segments are widest. */
const LABEL_AT = 87
/** The hub (a static knob over the centre) is 17% of the wheel, i.e. this radius in SVG units. */
const HUB_R = 17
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

interface Props {
  entries: WheelEntry[]
  /** Current rotation in degrees (clockwise); changing it animates the spin. */
  rotation: number
  /** Spin animation length; the click sound is timed to the same curve. */
  durationMs: number
  spinning: boolean
  compact: boolean
  /** After a spin: the winning segment is lit and the others dim. */
  winnerKey?: string
  /** The winning label has flown out of the wheel (see RevealFlyer), so it is hidden here. */
  revealing?: boolean
  onSpinEnd: () => void
  ref?: Ref<HTMLDivElement>
}

/**
 * Frosted-glass wheel: a static disc blurs the photo behind it, the tinted segments turn
 * above it, and a static gloss, hub and leaf pointer sit on top.
 */
export function Wheel({
  entries,
  rotation,
  durationMs,
  spinning,
  compact,
  winnerKey,
  revealing,
  onSpinEnd,
  ref,
}: Props) {
  const segments = segmentAngles(entries.map((e) => e.weight))
  const gradientId = `leaf-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const many = entries.length > 1
  const winner = (key: string) => (key === winnerKey ? ' is-winner' : '')
  const classes = ['wheel', compact && 'is-compact', winnerKey && 'has-winner', revealing && 'is-revealing']
  return (
    <div ref={ref} className={classes.filter(Boolean).join(' ')}>
      <div
        className="wheel-disc"
        style={{ backgroundColor: rgba(WHEEL_DISC.rgb, WHEEL_DISC.alpha) }}
        aria-hidden="true"
      />
      {/* The rotor clips the turning square's empty corners: sticking out of the screen, they would make phones zoom out. */}
      <div className="wheel-rotor">
        <svg
          className={`wheel-svg${spinning ? ' is-spinning' : ''}`}
          viewBox="-100 -100 200 200"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: `transform ${durationMs}ms ${SPIN_EASING.css}`,
          }}
          onTransitionEnd={(e) => {
            if (e.propertyName === 'transform') onSpinEnd()
          }}
          role="img"
          aria-label="Колесо зон уборки"
        >
          <circle r={BEZEL_R} fill="none" stroke="rgb(236 246 239 / 0.1)" strokeWidth={BEZEL_W} />
          {entries.map((entry, i) => {
            const tint = WHEEL_TINTS[tintIndex(i, entries.length)]
            const className = `wheel-seg${winner(entry.key)}`
            return many ? (
              <path
                key={entry.key}
                className={className}
                d={slicePath(segments[i].start, segments[i].end)}
                fill={tint.rgb}
                fillOpacity={tint.alpha}
              />
            ) : (
              <circle key={entry.key} className={className} r={R} fill={tint.rgb} fillOpacity={tint.alpha} />
            )
          })}
          {many &&
            segments.map((seg) => {
              const [x0, y0] = polar(seg.start, HUB_R - 1)
              const [x1, y1] = polar(seg.start, R)
              return (
                <line
                  key={`sep-${seg.start}`}
                  x1={x0}
                  y1={y0}
                  x2={x1}
                  y2={y1}
                  stroke="rgb(236 246 239 / 0.3)"
                  strokeWidth="0.55"
                />
              )
            })}
          <circle r={R} fill="none" stroke="rgb(236 246 239 / 0.32)" strokeWidth="0.55" />
          {winnerKey &&
            entries.map((entry, i) =>
              entry.key !== winnerKey ? null : many ? (
                <path key="outline" className="wheel-outline" d={slicePath(segments[i].start, segments[i].end)} />
              ) : (
                <circle key="outline" className="wheel-outline" r={R} />
              ),
            )}
          {many &&
            segments.map((seg) => {
              const [x, y] = polar(seg.start, BEZEL_R)
              return (
                <circle
                  key={`peg-${seg.start}`}
                  cx={x}
                  cy={y}
                  r={PEG_R}
                  fill="#eef3ea"
                  stroke="rgb(8 18 13 / 0.45)"
                  strokeWidth="0.5"
                />
              )
            })}
          {entries.map((entry, i) => {
            const { start, end } = segments[i]
            const span = end - start
            if (span < MIN_LABEL_DEG) return null
            const mid = many ? (start + end) / 2 : 90
            // Keep labels upright on screen at the current rotation.
            const flip = labelFlipped(mid, rotation)
            const lines = labelLines(wheelLabel(entry), span)
            return (
              <g key={`label-${entry.key}`} transform={`rotate(${mid})`}>
                <text
                  className={`wheel-label${winner(entry.key)}`}
                  data-key={entry.key}
                  data-angle={labelAngle(mid, rotation)}
                  fill={WHEEL_INK}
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
        </svg>
      </div>
      <div className="wheel-gloss" aria-hidden="true" />
      <div className="wheel-hub" aria-hidden="true">
        <Leaf strokeWidth={1.75} />
      </div>
      <svg className="wheel-pointer" viewBox="-16 -11 32 53" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2f7ec" />
            <stop offset="0.55" stopColor="#cfe0bf" />
            <stop offset="1" stopColor="#a3bd90" />
          </linearGradient>
        </defs>
        <path d="M0 -10 C 1.6 -6, 0.8 -2.5, 0 1" fill="none" stroke="#cfe0bf" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M0 40 C -13 26, -12 8, 0 0 C 12 8, 13 26, 0 40 Z" fill={`url(#${gradientId})`} />
        <g fill="none" stroke="rgb(46 80 52 / 0.42)" strokeWidth="0.8" strokeLinecap="round">
          <path d="M0 2 L0 36" />
          <path d="M0 9 Q -3.5 12 -6.5 17 M0 9 Q 3.5 12 6.5 17" />
          <path d="M0 17 Q -4 20.5 -7.5 26 M0 17 Q 4 20.5 7.5 26" />
          <path d="M0 25 Q -3 28 -5 32 M0 25 Q 3 28 5 32" />
        </g>
      </svg>
    </div>
  )
}
