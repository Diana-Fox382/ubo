/** A CSS `cubic-bezier()` timing function that JS can follow exactly (e.g. to time sounds). */
export interface Easing {
  /** The same curve for a CSS `transition`. */
  css: string
  /** Progress (0..1) reached at time fraction `t` (0..1). */
  at(t: number): number
  /** Time fraction (0..1) at which progress `p` (0..1) is reached. */
  timeOf(p: number): number
}

/** Solves f(s) = v for s in [0, 1]; f must grow with s. */
function solve(f: (s: number) => number, v: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (f(mid) < v) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * Control points must lie within [0, 1] (as in CSS for x; here also for y), so that both
 * coordinates grow along the curve and progress never goes backwards.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Easing {
  const curve = (a: number, b: number) => (s: number) => {
    const u = 1 - s
    return 3 * u * u * s * a + 3 * u * s * s * b + s * s * s
  }
  const x = curve(x1, x2)
  const y = curve(y1, y2)
  return {
    css: `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`,
    at: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : y(solve(x, t))),
    timeOf: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : x(solve(y, p))),
  }
}
