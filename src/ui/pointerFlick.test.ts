import { describe, expect, it } from 'vitest'
import { flickKeyframes } from './pointerFlick'

describe('flickKeyframes', () => {
  it('pushes the leaf at every peg and brings it back, in time order', () => {
    const times = [0, 45, 90, 400, 900]
    const frames = flickKeyframes(times, 1000)
    const offsets = frames.map((f) => f.offset as number)
    offsets.forEach((o, i) => {
      expect(o).toBeGreaterThanOrEqual(0)
      expect(o).toBeLessThanOrEqual(1)
      if (i > 0) expect(o).toBeGreaterThanOrEqual(offsets[i - 1])
    })
    const pushes = frames.filter((f) => f.transform === 'rotate(-12deg)')
    expect(pushes).toHaveLength(times.length)
    expect(frames.at(-1)?.transform).toBe('rotate(0deg)')
    // Slow pegs: a full flick (18 ms out, back by 110 ms); fast ones: a shiver within the gap.
    expect(pushes[3].offset).toBeCloseTo(0.418)
    expect(pushes[0].offset).toBeCloseTo(0.0135)
  })
  it('stays still without pegs', () => {
    expect(flickKeyframes([], 1000)).toHaveLength(2)
  })
})
