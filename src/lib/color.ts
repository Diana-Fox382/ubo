const INK_DARK = '#15241c'
const INK_LIGHT = '#eef3ea'

/** Relative luminance (WCAG) of a #rrggbb colour, 0 = black … 1 = white. */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two #rrggbb colours (1…21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Text colour for a segment: whichever of dark or light ink reads better on it. */
export function inkFor(hex: string): string {
  return contrast(INK_DARK, hex) >= contrast(INK_LIGHT, hex) ? INK_DARK : INK_LIGHT
}
