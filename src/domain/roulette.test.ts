import { describe, expect, it } from 'vitest'
import { DAY_MS, MAX_STALE_DAYS } from '../config/app'
import { addTask, completeTask } from './actions'
import {
  TASK_WEIGHT,
  buildWheel,
  describeTarget,
  landingRotation,
  pickWeightedIndex,
  segmentAngles,
  spin,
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
