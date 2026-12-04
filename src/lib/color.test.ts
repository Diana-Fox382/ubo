import { describe, expect, it } from 'vitest'
import { contrast, inkFor } from './color'

// Keep in sync with COLORS in src/ui/Wheel.tsx.
const WHEEL = ['#c7dbb5', '#52705a', '#e4e9d4', '#3f5f4d', '#a9c49b', '#7a8f6e', '#d6c7a6', '#4d6e60']

describe('wheel label colours', () => {
  it('every segment label is readable (contrast ≥ 4.5 : 1)', () => {
    for (const bg of WHEEL) {
      expect(contrast(inkFor(bg), bg), bg).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('light segments get dark text and dark segments get light text', () => {
    expect(inkFor('#e4e9d4')).toBe('#15241c')
    expect(inkFor('#3f5f4d')).toBe('#eef3ea')
  })
})
