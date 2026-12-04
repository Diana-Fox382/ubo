import { describe, expect, it } from 'vitest'
import { BRIGHTEST_BACKDROP, WHEEL_DISC, WHEEL_INK, WHEEL_TINTS } from '../config/wheel'
import { blend, contrast, luminance, rgba } from './color'

describe('colour helpers', () => {
  it('luminance and contrast follow WCAG', () => {
    expect(luminance('#000000')).toBe(0)
    expect(luminance('#ffffff')).toBeCloseTo(1)
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
  })
  it('blend lays a see-through colour over a solid one', () => {
    expect(blend('#ffffff', 0.5, '#000000')).toBe('#808080')
    expect(blend('#123456', 1, '#000000')).toBe('#123456')
    expect(blend('#123456', 0, '#abcdef')).toBe('#abcdef')
  })
  it('rgba writes a CSS colour with opacity', () => {
    expect(rgba('#0c1a13', 0.42)).toBe('rgb(12 26 19 / 0.42)')
  })
})

describe('wheel labels', () => {
  it('stay readable (≥ 4.5 : 1) on every glass segment, even over the lightest photo', () => {
    const disc = blend(WHEEL_DISC.rgb, WHEEL_DISC.alpha, BRIGHTEST_BACKDROP)
    for (const t of WHEEL_TINTS) {
      const segment = blend(t.rgb, t.alpha, disc)
      expect(contrast(WHEEL_INK, segment), t.rgb).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('light and dark segments take turns', () => {
    const lum = WHEEL_TINTS.map((t) => luminance(blend(t.rgb, t.alpha, '#1a2a20')))
    lum.forEach((l, i) => {
      const next = lum[(i + 1) % lum.length]
      expect(Math.abs(l - next), `segments ${i} and ${i + 1}`).toBeGreaterThan(0.01)
    })
  })
})
