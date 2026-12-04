import { describe, expect, it } from 'vitest'
import { DAY_MS, MAX_STALE_DAYS, SPIN_MS, SPIN_TICK_MIN_GAP_MS } from '../config/app'
import { addTask, completeTask } from './actions'
import {
  SPIN_EASING,
  TASK_WEIGHT,
  buildWheel,
  wheelLabel,
  describeTarget,
  landingRotation,
  pickWeightedIndex,
  segmentAngles,
  spin,
  spinTickTimes,
  stalestPart,
  targetLabel,
  zoneWeight,
} from './roulette'
import { createInitialState } from './seed'
import type { AppState, Zone } from './types'

const NOW = Date.UTC(2026, 11, 4, 12, 0)

/** A deterministic "random" source that returns the given values in turn. */
function seq(...values: number[]): () => number {
  let i = 0
  return () => values[i++ % values.length]
}

function tinyState(): AppState {
  const s = createInitialState()
  s.rooms = [
    { id: 'r1', name: 'Спальня' },
    { id: 'r2', name: 'Ванная' },
  ]
  s.zones = [
    { id: 'z-bath', roomId: 'r2', name: 'Ванная', parts: [], enabled: true },
    { id: 'z-bed', roomId: 'r1', name: 'Кровать', parts: [], enabled: true, hint: 'заправить постель' },
    {
      id: 'z-shelf',
      roomId: 'r1',
      name: 'Книжная полка',
      enabled: true,
      parts: [
        { id: 'p1', name: 'Коробка 1', lastCleanedAt: NOW - 2 * DAY_MS },
        { id: 'p2', name: 'Коробка 2' },
        { id: 'p3', name: 'Коробка 3' },
      ],
    },
    { id: 'z-off', roomId: 'r1', name: 'Выключенная', parts: [], enabled: false },
  ]
  return s
}

describe('zoneWeight', () => {
  it('never cleaned = maximum', () => {
    expect(zoneWeight(undefined, NOW)).toBe(1 + MAX_STALE_DAYS)
  })
  it('just cleaned = 1, grows by a day, and is capped', () => {
    expect(zoneWeight(NOW, NOW)).toBe(1)
    expect(zoneWeight(NOW - 3 * DAY_MS, NOW)).toBe(4)
    expect(zoneWeight(NOW - 100 * DAY_MS, NOW)).toBe(1 + MAX_STALE_DAYS)
  })
  it('a future timestamp (clock change) counts as just cleaned', () => {
    expect(zoneWeight(NOW + DAY_MS, NOW)).toBe(1)
  })
})

describe('pickWeightedIndex', () => {
  it('maps the random number onto the weights', () => {
    expect(pickWeightedIndex([1, 1, 2], () => 0)).toBe(0)
    expect(pickWeightedIndex([1, 1, 2], () => 0.3)).toBe(1)
    expect(pickWeightedIndex([1, 1, 2], () => 0.5)).toBe(2)
    expect(pickWeightedIndex([1, 1, 2], () => 0.9999)).toBe(2)
  })
  it('never picks zero, negative or broken weights', () => {
    expect(pickWeightedIndex([0, 5, -1, Number.NaN], () => 0.99)).toBe(1)
  })
  it('returns -1 when nothing can be picked', () => {
    expect(pickWeightedIndex([], () => 0.5)).toBe(-1)
    expect(pickWeightedIndex([0, 0], () => 0.5)).toBe(-1)
  })
  it('favours heavier items over many draws', () => {
    let state = 12345
    const rnd = () => ((state = (state * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
    const counts = [0, 0]
    for (let i = 0; i < 4000; i++) counts[pickWeightedIndex([1, 3], rnd)]++
    expect(counts[1] / 4000).toBeGreaterThan(0.7)
    expect(counts[1] / 4000).toBeLessThan(0.8)
  })
})

describe('buildWheel', () => {
  it('orders zones by room, skips disabled zones and done tasks, adds open tasks', () => {
    let s = tinyState()
    s = addTask(s, 'Разобрать вещи на стуле', NOW)
    s = addTask(s, 'Уже сделано', NOW)
    s = completeTask(s, s.tasks[1].id, NOW)
    const wheel = buildWheel(s, NOW)
    expect(wheel.map((e) => e.label)).toEqual(['Кровать', 'Книжная полка', 'Ванная', 'Разобрать вещи на стуле'])
    expect(wheel[3].weight).toBe(TASK_WEIGHT)
    expect(TASK_WEIGHT).toBeGreaterThan(1 + MAX_STALE_DAYS)
    expect(wheel.map(wheelLabel).slice(2)).toEqual(['Ванная', '✎ Разобрать вещи на стуле'])
  })
  it('a zone with a recently cleaned part is fresh', () => {
    const s = tinyState()
    s.zones[2].lastCleanedAt = NOW - DAY_MS
    const shelf = buildWheel(s, NOW).find((e) => e.key === 'z-shelf')!
    expect(shelf.weight).toBe(2)
  })
})

describe('stalestPart', () => {
  it('prefers never-cleaned parts in list order, then the oldest', () => {
    const zone = tinyState().zones[2]
    expect(stalestPart(zone)?.id).toBe('p2')
    const allCleaned: Zone = {
      ...zone,
      parts: zone.parts.map((p, i) => ({ ...p, lastCleanedAt: NOW - (i === 2 ? 5 : 1) * DAY_MS })),
    }
    expect(stalestPart(allCleaned)?.id).toBe('p3')
  })
  it('is undefined for a zone without parts', () => {
    expect(stalestPart(tinyState().zones[0])).toBeUndefined()
  })
})

describe('spin', () => {
  it('fills in the stalest part for zones with parts', () => {
    const s = tinyState()
    // Wheel: Кровать, Книжная полка, Ванная — equal weights; 0.5 lands on the shelf.
    const result = spin(s, NOW, () => 0.5)!
    expect(result.index).toBe(1)
    expect(result.target).toEqual({ kind: 'zone', zoneId: 'z-shelf', partId: 'p2' })
  })
  it('«Перекрутить» never repeats the previous result when there is a choice', () => {
    const s = tinyState()
    for (const r of [0, 0.2, 0.5, 0.8, 0.999]) {
      expect(spin(s, NOW, () => r, 'z-shelf')!.target).not.toMatchObject({ zoneId: 'z-shelf' })
    }
  })
  it('can repeat when there is only one option, and returns null when there is none', () => {
    const s = tinyState()
    s.zones = [s.zones[0]]
    expect(spin(s, NOW, seq(0.3), 'z-bath')!.target).toEqual({ kind: 'zone', zoneId: 'z-bath' })
    s.zones = []
    expect(spin(s, NOW)).toBeNull()
  })
})

describe('describeTarget / targetLabel', () => {
  it('shows room, zone, part and hint; hides the room when it repeats the zone name', () => {
    const s = tinyState()
    const shelf = describeTarget(s, { kind: 'zone', zoneId: 'z-shelf', partId: 'p3' })!
    expect(targetLabel(shelf)).toBe('Спальня · Книжная полка · Коробка 3')
    const bath = describeTarget(s, { kind: 'zone', zoneId: 'z-bath' })!
    expect(targetLabel(bath)).toBe('Ванная')
    expect(describeTarget(s, { kind: 'zone', zoneId: 'z-bed' })!.hint).toBe('заправить постель')
  })
  it('describes tasks and returns null for deleted targets', () => {
    const s = addTask(tinyState(), '  Разобрать   вещи на стуле ', NOW)
    const view = describeTarget(s, { kind: 'task', taskId: s.tasks[0].id })!
    expect(view).toMatchObject({ isTask: true, title: 'Разобрать вещи на стуле' })
    expect(describeTarget(s, { kind: 'task', taskId: 'gone' })).toBeNull()
    expect(describeTarget(s, { kind: 'zone', zoneId: 'gone' })).toBeNull()
  })
})

describe('wheel geometry', () => {
  it('segments are proportional and cover the full circle', () => {
    const segs = segmentAngles([1, 1, 2])
    expect(segs).toEqual([
      { start: 0, end: 90 },
      { start: 90, end: 180 },
      { start: 180, end: 360 },
    ])
  })
  it('the pointer at the top lands inside the chosen segment after several turns', () => {
    const segs = segmentAngles([3, 1, 5, 2, 7])
    for (const [i, seg] of segs.entries()) {
      for (const current of [0, 123.4, 3600 + 17]) {
        for (const r of [0, 0.5, 0.999]) {
          const rot = landingRotation(current, seg, () => r)
          expect(rot).toBeGreaterThanOrEqual(current + 5 * 360)
          expect(rot).toBeLessThan(current + 6 * 360)
          // Wheel point under the pointer = -rotation (mod 360).
          const under = (((-rot % 360) + 360) % 360)
          expect(under, `segment ${i}`).toBeGreaterThan(seg.start)
          expect(under, `segment ${i}`).toBeLessThan(seg.end)
        }
      }
    }
  })
})

describe('spin clicks', () => {
  const linear = (p: number) => p
  /** Distance (degrees) from the wheel point under the pointer to the nearest segment edge. */
  const edgeDistance = (rot: number, starts: number[]) => {
    const under = (((-rot % 360) + 360) % 360)
    return Math.min(...starts.map((a) => Math.min(Math.abs(under - a), 360 - Math.abs(under - a))))
  }

  it('one click per edge passing the pointer, in order, inside the spin', () => {
    const segs = segmentAngles([1, 1, 1, 1]) // edges at 0, 90, 180, 270
    const times = spinTickTimes(segs, 0, 765, 1000, linear)
    // Rotations 90, 180, …, 720 bring an edge under the pointer: 8 clicks.
    expect(times).toHaveLength(8)
    expect(times[0]).toBeCloseTo((90 / 765) * 1000)
    expect(times.at(-1)).toBeCloseTo((720 / 765) * 1000)
  })

  it('with the real curve, every click happens exactly when an edge is under the pointer', () => {
    const segs = segmentAngles([3, 1, 5, 2, 7, 4])
    const from = 123.4
    const to = landingRotation(from, segs[2], () => 0.5)
    const times = spinTickTimes(segs, from, to, SPIN_MS, SPIN_EASING.timeOf)
    expect(times.length).toBeGreaterThanOrEqual(6 * 5)
    expect(times.length).toBeLessThanOrEqual(6 * 6)
    for (const t of times) {
      const rot = from + (to - from) * SPIN_EASING.at(t / SPIN_MS)
      expect(edgeDistance(rot, segs.map((g) => g.start))).toBeLessThan(1e-6)
    }
  })

  it('even segments: a steady rattle, then every edge, and the rhythm only slows down', () => {
    const segs = segmentAngles(new Array(15).fill(1))
    const to = landingRotation(0, segs[0], () => 0.5)
    const all = spinTickTimes(segs, 0, to, SPIN_MS, SPIN_EASING.timeOf)
    const ticks = spinTickTimes(segs, 0, to, SPIN_MS, SPIN_EASING.timeOf, SPIN_TICK_MIN_GAP_MS)
    const gaps = ticks.slice(1).map((t, i) => t - ticks[i])
    expect(gaps[0]).toBeCloseTo(SPIN_TICK_MIN_GAP_MS, 6)
    gaps.forEach((g, i) => {
      expect(g).toBeGreaterThanOrEqual(SPIN_TICK_MIN_GAP_MS - 1e-6)
      if (i > 0) expect(g).toBeGreaterThanOrEqual(gaps[i - 1] - 1e-6)
    })
    expect(gaps.at(-1)!).toBeGreaterThan(SPIN_TICK_MIN_GAP_MS * 5)
    // After the rattle, every click is a real edge, and the last edge is never dropped.
    const firstEdge = ticks.findIndex((t) => all.includes(t))
    expect(ticks.slice(firstEdge).every((t) => all.includes(t))).toBe(true)
    expect(ticks.at(-1)).toBe(all.at(-1))
    expect(ticks.at(-1)!).toBeLessThan(SPIN_MS)
    expect(ticks[0]).toBeGreaterThanOrEqual(all[0] - 1e-9)
  })

  it('uneven segments (a zone cleaned yesterday is tiny): no two clicks closer than the gap', () => {
    const segs = segmentAngles([15, 1, 15, 2, 15, 15, 1, 45])
    const to = landingRotation(37, segs[3], () => 0.3)
    const ticks = spinTickTimes(segs, 37, to, SPIN_MS, SPIN_EASING.timeOf, SPIN_TICK_MIN_GAP_MS)
    expect(ticks.length).toBeGreaterThan(10)
    ticks.slice(1).forEach((t, i) => expect(t - ticks[i]).toBeGreaterThanOrEqual(SPIN_TICK_MIN_GAP_MS - 1e-6))
  })

  it('no clicks without movement', () => {
    expect(spinTickTimes(segmentAngles([1, 1]), 100, 100, 1000, linear)).toEqual([])
    expect(spinTickTimes(segmentAngles([1, 1]), 0, 720, 0, linear)).toEqual([])
    expect(spinTickTimes([], 0, 720, 1000, linear)).toEqual([])
  })
})
