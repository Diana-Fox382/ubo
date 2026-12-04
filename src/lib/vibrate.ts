/** Vibration (works on Android; iPhone browsers ignore it). */
export function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // not allowed yet (needs a tap first) or unsupported
  }
}

export const END_VIBRATION = [300, 150, 300, 150, 600]
