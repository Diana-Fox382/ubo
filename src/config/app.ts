/** App-wide tunables. Change behaviour here, not inside the logic. */

/** Timer lengths offered on the result card, in minutes. */
export const DURATION_OPTIONS_MIN = [5, 10, 15, 30] as const

/** Default timer length for a fresh install, in minutes (owner's choice). */
export const DEFAULT_DURATION_MIN = 30

/** "Ещё N минут" button on the finish screen. */
export const EXTRA_MINUTES = 5

/** A zone's chance grows by 1 per day since it was last cleaned, up to this many days. */
export const MAX_STALE_DAYS = 14

/** An own task weighs this many times more than the most neglected zone. */
export const TASK_WEIGHT_FACTOR = 3

/** Play the end-of-timer sound only if the timer ended at most this long ago (ms). */
export const END_SOUND_GRACE_MS = 5000

export const MINUTE_MS = 60_000
export const DAY_MS = 24 * 60 * MINUTE_MS

/** Spin animation length (ms); shorter when the phone asks for reduced motion. */
export const SPIN_MS = 3800
export const SPIN_MS_REDUCED = 600

/** The spin's CSS easing curve, cubic-bezier(x1, y1, x2, y2): fast start, long soft stop. */
export const SPIN_CURVE = [0.12, 0.8, 0.18, 1] as const

/** Spin clicks closer than this (ms) are merged: a quick rattle at full speed instead of a buzz. */
export const SPIN_TICK_MIN_GAP_MS = 45

/**
 * After the wheel stops, the winning label flies out to a close-up (FLY), stays there (HOLD),
 * then lands as the result card's title (LAND) while the wheel shrinks (RESIZE).
 */
export const REVEAL_FLY_MS = 850
export const REVEAL_HOLD_MS = 700
export const REVEAL_LAND_MS = 480
export const WHEEL_RESIZE_MS = 440
