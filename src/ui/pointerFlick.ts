import { prefersReducedMotion } from '../lib/motion'

/** How far (deg) a peg pushes the leaf pointer aside. */
const FLICK_DEG = 12
const RISE_MS = 18
const RETURN_MS = 110

/**
 * Keyframes for the leaf pointer over a whole spin: at each peg (the moments of the click
 * sound) the leaf is pushed aside and springs back. The wheel turns clockwise, so the pegs
 * pass the leaf's tip from left to right and push it to the right (a negative turn about its
 * stem). Fast pegs make it shiver, slow ones make separate flicks.
 */
export function flickKeyframes(times: number[], durationMs: number): Keyframe[] {
  const frames: Keyframe[] = [{ offset: 0, transform: 'rotate(0deg)' }]
  const at = (ms: number) => Math.min(1, Math.max(0, ms / durationMs))
  times.forEach((t, i) => {
    const gap = i + 1 < times.length ? times[i + 1] - t : Infinity
    frames.push(
      { offset: at(t), transform: 'rotate(0deg)', easing: 'ease-out' },
      {
        offset: at(t + Math.min(RISE_MS, gap * 0.3)),
        transform: `rotate(${-FLICK_DEG}deg)`,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      { offset: at(t + Math.min(RETURN_MS, gap * 0.95)), transform: 'rotate(0deg)' },
    )
  })
  frames.push({ offset: 1, transform: 'rotate(0deg)' })
  return frames
}

/** Starts the pointer's flicks for a spin (nothing when the phone asks for less motion). */
export function flickPointer(wheel: HTMLElement | null, times: number[], durationMs: number): void {
  const pointer = wheel?.querySelector('.wheel-pointer')
  if (!pointer || !times.length || prefersReducedMotion()) return
  for (const a of pointer.getAnimations()) a.cancel()
  pointer.animate(flickKeyframes(times, durationMs), { duration: durationMs })
}
