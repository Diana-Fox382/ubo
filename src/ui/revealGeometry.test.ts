import { describe, expect, it } from 'vitest'
import { closeUpScale, labelAngle, labelFlipped, poseTransform } from './revealGeometry'

describe('label angle on screen', () => {
  it('runs along the radius and is never upside down', () => {
    // A segment in the middle of the right half: the label lies flat, reading towards the rim.
    expect(labelAngle(90, 0)).toBe(0)
    // Left half: flipped, reading from the rim inwards — again flat on screen.
    expect(labelAngle(270, 0)).toBe(0)
    expect(labelFlipped(270, 0)).toBe(true)
    expect(labelFlipped(90, 0)).toBe(false)
    for (let mid = 0; mid < 360; mid += 7) {
      for (const rot of [0, 1234.5, -77]) {
        const a = labelAngle(mid, rot)
        expect(a).toBeGreaterThanOrEqual(-90)
        expect(a).toBeLessThanOrEqual(90)
      }
    }
  })
  it('a winner just under the pointer is nearly vertical', () => {
    expect(labelAngle(20, 345)).toBe(-85) // 5° right of the top
    expect(labelAngle(20, 335)).toBe(85) // 5° left of the top, flipped
  })
})

describe('poseTransform', () => {
  it('places the centre of the box at the pose', () => {
    expect(poseTransform({ x: 200, y: 300, angle: -85, scale: 0.3 }, 100, 40)).toBe(
      'translate(150px, 280px) rotate(-85deg) scale(0.3)',
    )
  })
})

describe('closeUpScale', () => {
  it('zooms short titles up to the limit and fits long ones on the screen', () => {
    expect(closeUpScale(80, 22, 412)).toBe(1.3)
    const s = closeUpScale(330, 22, 412)
    expect((330 + 44) * s).toBeCloseTo(412 - 36)
    expect(closeUpScale(5000, 22, 412)).toBe(0.5)
  })
})
