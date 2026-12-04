import { DAY_MS, MAX_STALE_DAYS, SPIN_CURVE, TASK_WEIGHT_FACTOR } from '../config/app'
import { cubicBezier } from '../lib/easing'
import type { AppState, Part, Target, Zone } from './types'

/** Chance weight of a zone: 1 + days since last cleaning, capped; never cleaned = cap. */
export function zoneWeight(lastCleanedAt: number | undefined, now: number): number {
  if (lastCleanedAt === undefined) return 1 + MAX_STALE_DAYS
  const days = Math.max(0, (now - lastCleanedAt) / DAY_MS)
  return 1 + Math.min(days, MAX_STALE_DAYS)
}

/** Own tasks come up noticeably more often than even the most neglected zone. */
export const TASK_WEIGHT = TASK_WEIGHT_FACTOR * (1 + MAX_STALE_DAYS)

export interface WheelEntry {
  /** Zone id or task id. */
  key: string
  /** Zone targets carry no part here: the part is chosen after the wheel stops. */
  target: Target
  /** Short text for the wheel segment. */
  label: string
  weight: number
}

/** Everything that can come up in the roulette, in display order: zones by room, then own tasks. */
/** Text of an entry on the wheel: own tasks are marked with a pencil. */
export function wheelLabel(entry: WheelEntry): string {
  return entry.target.kind === 'task' ? `✎ ${entry.label}` : entry.label
}

export function buildWheel(state: AppState, now: number): WheelEntry[] {
  const roomOrder = new Map(state.rooms.map((r, i) => [r.id, i]))
  const zones = state.zones
    .map((zone, index) => ({ zone, index }))
    .filter(({ zone }) => zone.enabled)
    .sort(
      (a, b) =>
        (roomOrder.get(a.zone.roomId) ?? Infinity) - (roomOrder.get(b.zone.roomId) ?? Infinity) ||
        a.index - b.index,
    )
  const entries: WheelEntry[] = zones.map(({ zone }) => ({
    key: zone.id,
    target: { kind: 'zone', zoneId: zone.id },
    label: zone.name,
    weight: zoneWeight(zone.lastCleanedAt, now),
  }))
  for (const task of state.tasks) {
    if (task.doneAt !== undefined) continue
    entries.push({
      key: task.id,
      target: { kind: 'task', taskId: task.id },
      label: task.text,
      weight: TASK_WEIGHT,
    })
  }
  return entries
}

/** Weighted random index; `rnd` returns a number in [0, 1). Returns -1 if nothing can be picked. */
export function pickWeightedIndex(weights: number[], rnd: () => number = Math.random): number {
  const positive = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0))
  const total = positive.reduce((sum, w) => sum + w, 0)
  if (total <= 0) return -1
  let x = rnd() * total
  for (let i = 0; i < positive.length; i++) {
    if (x < positive[i]) return i
    x -= positive[i]
  }
  // Floating-point edge case: fall back to the last pickable item.
  for (let i = positive.length - 1; i >= 0; i--) if (positive[i] > 0) return i
  return -1
}

/** The part that has gone longest without cleaning: never-cleaned first, ties by list order. */
export function stalestPart(zone: Zone): Part | undefined {
  let best: Part | undefined
  for (const part of zone.parts) {
    if (!best || (part.lastCleanedAt ?? -Infinity) < (best.lastCleanedAt ?? -Infinity)) best = part
  }
  return best
}

export interface SpinResult {
  /** Index in the wheel built for the same state and time. */
  index: number
  /** Final target, with the part filled in for zones that have parts. */
  target: Target
}

/**
 * Picks what to clean. `excludeKey` skips the previous result on «Перекрутить»
 * (unless it is the only option).
 */
export function spin(
  state: AppState,
  now: number,
  rnd: () => number = Math.random,
  excludeKey?: string,
): SpinResult | null {
  const wheel = buildWheel(state, now)
  const canExclude = excludeKey !== undefined && wheel.length > 1
  const weights = wheel.map((e) => (canExclude && e.key === excludeKey ? 0 : e.weight))
  const index = pickWeightedIndex(weights, rnd)
  if (index < 0) return null
  const { target } = wheel[index]
  if (target.kind === 'zone') {
    const zone = state.zones.find((z) => z.id === target.zoneId)
    const part = zone ? stalestPart(zone) : undefined
    if (part) return { index, target: { kind: 'zone', zoneId: target.zoneId, partId: part.id } }
  }
  return { index, target }
}

export interface TargetView {
  isTask: boolean
  title: string
  room?: string
  part?: string
  hint?: string
}

/** Human-readable description of a target, or null if it no longer exists. */
export function describeTarget(state: AppState, target: Target): TargetView | null {
  if (target.kind === 'task') {
    const task = state.tasks.find((t) => t.id === target.taskId)
    return task ? { isTask: true, title: task.text } : null
  }
  const zone = state.zones.find((z) => z.id === target.zoneId)
  if (!zone) return null
  const room = state.rooms.find((r) => r.id === zone.roomId)
  const part = target.partId ? zone.parts.find((p) => p.id === target.partId) : undefined
  return {
    isTask: false,
    title: zone.name,
    room: room && room.name !== zone.name ? room.name : undefined,
    part: part?.name,
    hint: zone.hint,
  }
}

/** One-line label, e.g. "Спальня · Книжная полка · Коробка 3". */
export function targetLabel(view: TargetView): string {
  return [view.room, view.title, view.part].filter(Boolean).join(' · ')
}

export interface Segment {
  /** Degrees clockwise from the top. */
  start: number
  end: number
}

/** Wheel segments sized by weight (an honest wheel), clockwise from the top. */
export function segmentAngles(weights: number[]): Segment[] {
  const total = weights.reduce((s, w) => s + w, 0)
  let angle = 0
  return weights.map((w) => {
    const size = total > 0 ? (w / total) * 360 : 360 / weights.length
    const seg = { start: angle, end: angle + size }
    angle += size
    return seg
  })
}

/**
 * Final rotation (degrees, clockwise) that makes the pointer at the top land inside `seg`,
 * after at least `turns` full turns from `current`. Lands away from the segment edges.
 */
export function landingRotation(current: number, seg: Segment, rnd: () => number = Math.random, turns = 5): number {
  const point = seg.start + (seg.end - seg.start) * (0.2 + 0.6 * rnd())
  const base = current + 360 * turns
  const wanted = (((-point % 360) + 360) % 360)
  const delta = (((wanted - (base % 360)) % 360) + 360) % 360
  return base + delta
}

/** The spin animation's easing; the wheel's CSS transition and the click sound both use it. */
export const SPIN_EASING = cubicBezier(...SPIN_CURVE)

/**
 * Moments (ms after the spin starts) for the click sound of a spin from rotation `from` to `to`
 * (degrees, clockwise) over `durationMs` along `timeOf` (time fraction at which a progress
 * fraction is reached). A click is a segment edge passing the pointer at the top.
 *
 * With `minGapMs`, no two clicks are closer than that. While the edges pass faster (on average
 * over a turn, and the next one too), the clicks are a steady rattle at that fastest rate,
 * ending on the first edge slow enough to follow: so the rhythm only ever slows down. From there
 * every edge clicks, except one closer than `minGapMs` to the previous click (a tiny segment).
 */
export function spinTickTimes(
  segments: Segment[],
  from: number,
  to: number,
  durationMs: number,
  timeOf: (progress: number) => number,
  minGapMs = 0,
): number[] {
  const span = to - from
  if (!(span > 0) || !(durationMs > 0)) return []
  const edges: number[] = []
  for (const seg of segments) {
    // The edge at wheel angle a is under the pointer when rotation ≡ -a (mod 360).
    const residue = (((-seg.start % 360) + 360) % 360)
    let rot = residue + 360 * (Math.floor((from - residue) / 360) + 1)
    for (; rot < to; rot += 360) edges.push(timeOf((rot - from) / span) * durationMs)
  }
  edges.sort((a, b) => a - b)
  if (!(minGapMs > 0) || edges.length < 2) return edges

  const last = edges.length - 1
  const meanGap = (i: number) => {
    const k = Math.min(i + segments.length, last)
    return k > i ? (edges[k] - edges[i]) / (k - i) : Infinity
  }
  const follow = edges.findIndex((t, i) => i === last || (edges[i + 1] - t >= minGapMs && meanGap(i) >= minGapMs))
  const ticks: number[] = []
  for (let t = edges[follow] - minGapMs; t >= edges[0] - 1e-9; t -= minGapMs) ticks.push(t)
  ticks.reverse()
  let prev = -Infinity
  for (let i = follow; i <= last; i++) {
    if (edges[i] - prev >= minGapMs) {
      ticks.push(edges[i])
      prev = edges[i]
    }
  }
  return ticks
}
