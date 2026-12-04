import { describe, expect, it } from 'vitest'
import { SPIN_CURVE } from '../config/app'
import { cubicBezier } from './easing'

describe('cubicBezier', () => {
  it('the linear curve changes nothing', () => {
    const e = cubicBezier(0, 0, 1, 1)
    for (const t of [0.1, 0.25, 0.5, 0.9]) {
      expect(e.at(t)).toBeCloseTo(t, 6)
      expect(e.timeOf(t)).toBeCloseTo(t, 6)
    }
  })

  it('timeOf is the inverse of at, ends included', () => {
    const e = cubicBezier(...SPIN_CURVE)
    for (const p of [0.001, 0.1, 0.5, 0.9, 0.99, 0.999]) expect(e.at(e.timeOf(p))).toBeCloseTo(p, 6)
    expect([e.at(0), e.at(1), e.timeOf(0), e.timeOf(1)]).toEqual([0, 1, 0, 1])
    expect(e.at(-1)).toBe(0)
    expect(e.timeOf(2)).toBe(1)
  })

  it('the spin curve starts fast and stops softly', () => {
    const e = cubicBezier(...SPIN_CURVE)
    expect(e.at(0.1)).toBeGreaterThan(0.5)
    expect(e.at(0.7)).toBeGreaterThan(0.98)
    expect(e.css).toBe('cubic-bezier(0.12, 0.8, 0.18, 1)')
  })
})
