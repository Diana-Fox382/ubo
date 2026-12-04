/**
 * The wheel is frosted glass, like the cards: a dark disc that blurs the photo behind it,
 * and segments of tinted glass on top, light and dark in turn. Labels are always light.
 */
export interface Tint {
  rgb: string
  alpha: number
}

/** The frosted disc under the segments. */
export const WHEEL_DISC: Tint = { rgb: '#0c1a13', alpha: 0.42 }

export const WHEEL_TINTS: readonly Tint[] = [
  { rgb: '#e2f0d6', alpha: 0.26 }, // pale sage
  { rgb: '#0a1711', alpha: 0.38 }, // smoked
  { rgb: '#bcd3a8', alpha: 0.3 }, // sage
  { rgb: '#203a2c', alpha: 0.5 }, // deep green
  { rgb: '#d6c7a6', alpha: 0.3 }, // sand
  { rgb: '#16301f', alpha: 0.44 }, // moss
]

export const WHEEL_INK = '#f1f5ee'

/**
 * The lightest the blurred photo gets behind the wheel (measured on «Клевер», the lightest
 * background, see docs/DECISIONS.md). Label contrast is checked against it.
 */
export const BRIGHTEST_BACKDROP = '#40604a'

/** Tint of segment `i` of `count`: light and dark in turn; the last never repeats the first, which it touches. */
export function tintIndex(i: number, count: number): number {
  const n = WHEEL_TINTS.length
  return i === count - 1 && count > 1 && i % n === 0 ? 2 : i % n
}
