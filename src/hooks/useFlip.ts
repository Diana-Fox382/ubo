import { useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion } from '../lib/motion'

/**
 * When `key` changes, the element jumps to its new place and size in the layout, and this
 * animates it there from where it was on screen before (the "FLIP" technique: only a
 * transform moves, so the rest of the page is laid out once and does not wobble).
 */
export function useFlip(ref: RefObject<HTMLElement | null>, key: unknown, durationMs: number): void {
  // Centre (in page coordinates, so scrolling in between does not matter) and width.
  const last = useRef<{ x: number; y: number; w: number } | null>(null)
  const lastKey = useRef(key)
  // After every render: remember where the element is, to start from there next time.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const now = { x: r.left + r.width / 2 + window.scrollX, y: r.top + r.height / 2 + window.scrollY, w: r.width }
    const prev = last.current
    last.current = now
    if (Object.is(lastKey.current, key)) return
    lastKey.current = key
    if (!prev || !now.w || prefersReducedMotion()) return
    const dx = prev.x - now.x
    const dy = prev.y - now.y
    const k = prev.w / now.w
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(k - 1) < 0.01) return
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k})` }, { transform: 'none' }], {
      duration: durationMs,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    })
  })
}
