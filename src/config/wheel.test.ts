import { describe, expect, it } from 'vitest'
import { WHEEL_TINTS, tintIndex } from './wheel'

describe('tintIndex', () => {
  it('never gives touching segments the same tint, the last and the first included', () => {
    for (let count = 2; count <= 30; count++) {
      const tints = Array.from({ length: count }, (_, i) => tintIndex(i, count))
      tints.forEach((t, i) => {
        expect(t).toBeGreaterThanOrEqual(0)
        expect(t).toBeLessThan(WHEEL_TINTS.length)
        expect(t, `count ${count}, segment ${i}`).not.toBe(tints[(i + 1) % count])
      })
    }
  })
  it('alternates light and dark when the count allows it', () => {
    for (let count = 2; count <= 30; count += 2) {
      const tints = Array.from({ length: count }, (_, i) => tintIndex(i, count))
      tints.forEach((t, i) => expect(t % 2, `count ${count}, segment ${i}`).toBe(i % 2))
    }
  })
})
