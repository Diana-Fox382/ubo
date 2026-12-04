import { useLayoutEffect, useRef, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { REVEAL_FLY_MS, REVEAL_HOLD_MS, REVEAL_LAND_MS } from '../config/app'
import { closeUpScale, poseTransform, type Pose } from './revealGeometry'

/** Text on the wheel is set in the sans font; the title in the serif, which looks about this much smaller. */
const SERIF_TO_SANS = 1.25
/** Side padding of the result card (`.card`): the title wraps to the card's inner width. */
const CARD_PAD_PX = 20

interface Props {
  title: string
  winnerKey: string
  wheel: RefObject<HTMLDivElement | null>
  /** The result card's title to land on: given once the card is shown. */
  target: RefObject<HTMLElement | null> | null
  /** The close-up has been on screen long enough: time to show the card. */
  onCloseUp: () => void
  onLanded: () => void
}

/**
 * The winning label, flying: out of the wheel (turning flat and growing) to a close-up on a
 * glass plate over the wheel's centre, and from there onto the result card's title.
 * Purely decorative (the card says the same), so hidden from screen readers.
 */
export function RevealFlyer({ title, winnerKey, wheel, target, onCloseUp, onLanded }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLParagraphElement>(null)
  const glass = useRef<HTMLDivElement>(null)
  const closeUp = useRef<Pose | null>(null)
  const callbacks = useRef({ onCloseUp, onLanded })
  useLayoutEffect(() => {
    callbacks.current = { onCloseUp, onLanded }
  })

  // Out of the wheel, to the close-up.
  useLayoutEffect(() => {
    const el = root.current
    const wheelEl = wheel.current
    if (!el || !text.current || !glass.current || !wheelEl) {
      callbacks.current.onCloseUp()
      return
    }
    const home = wheelEl.parentElement
    if (home) el.style.maxWidth = `${home.clientWidth - 2 * CARD_PAD_PX}px`
    const w = el.offsetWidth
    const h = el.offsetHeight
    const wr = wheelEl.getBoundingClientRect()
    const centre = { x: wr.left + wr.width / 2, y: wr.top + wr.height / 2 }
    const titlePx = parseFloat(getComputedStyle(text.current).fontSize) || 37
    const label = wheelEl.querySelector<SVGTextElement>(`.wheel-label[data-key="${CSS.escape(winnerKey)}"]`)
    let from: Pose
    if (label) {
      const lr = label.getBoundingClientRect()
      // SVG font size is in wheel units: the wheel is 200 units wide.
      const labelPx = (parseFloat(getComputedStyle(label).fontSize) * wr.width) / 200
      from = {
        x: lr.left + lr.width / 2,
        y: lr.top + lr.height / 2,
        angle: Number(label.dataset.angle) || 0,
        scale: (labelPx * SERIF_TO_SANS) / titlePx,
      }
    } else {
      // A sliver too thin for a label: start small, just under the pointer.
      from = { x: centre.x, y: wr.top + wr.height * 0.22, angle: 0, scale: 0.2 }
    }
    const padX = (glass.current.offsetWidth - w) / 2
    const to: Pose = { ...centre, angle: 0, scale: closeUpScale(w, padX, document.documentElement.clientWidth) }
    closeUp.current = to
    el.animate(
      [
        { transform: poseTransform(from, w, h), easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)' },
        { transform: poseTransform({ ...to, scale: to.scale * 1.06 }, w, h), offset: 0.72, easing: 'ease-in-out' },
        { transform: poseTransform(to, w, h) },
      ],
      { duration: REVEAL_FLY_MS, fill: 'forwards' },
    )
    text.current.animate([{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1 }], {
      duration: REVEAL_FLY_MS,
      fill: 'both',
    })
    glass.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.18 }, { opacity: 1, offset: 0.6 }, { opacity: 1 }], {
      duration: REVEAL_FLY_MS,
      fill: 'both',
    })
    const timer = window.setTimeout(() => callbacks.current.onCloseUp(), REVEAL_FLY_MS + REVEAL_HOLD_MS)
    return () => window.clearTimeout(timer)
  }, [wheel, winnerKey])

  // From the close-up onto the card's title, which fades in underneath as the flyer fades out.
  useLayoutEffect(() => {
    if (!target) return
    const el = root.current
    const titleEl = target.current
    const from = closeUp.current
    if (!el || !text.current || !glass.current || !titleEl || !from) {
      callbacks.current.onLanded()
      return
    }
    const w = el.offsetWidth
    const h = el.offsetHeight
    const tr = titleEl.getBoundingClientRect()
    const to: Pose = { x: tr.left + tr.width / 2, y: tr.top + tr.height / 2, angle: 0, scale: 1 }
    for (const a of el.getAnimations()) a.cancel()
    const move = el.animate([{ transform: poseTransform(from, w, h) }, { transform: poseTransform(to, w, h) }], {
      duration: REVEAL_LAND_MS,
      easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)',
      fill: 'forwards',
    })
    text.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], {
      duration: REVEAL_LAND_MS,
      fill: 'forwards',
    })
    glass.current.animate([{ opacity: 1 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], {
      duration: REVEAL_LAND_MS,
      fill: 'forwards',
    })
    const titleIn = titleEl.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], {
      duration: REVEAL_LAND_MS,
    })
    move.finished.then(() => callbacks.current.onLanded()).catch(() => {})
    return () => titleIn.cancel()
  }, [target])

  return createPortal(
    <div ref={root} className="reveal-flyer" aria-hidden="true">
      <div ref={glass} className="glass reveal-glass" style={{ animationDelay: `${REVEAL_FLY_MS - 150}ms` }} />
      <p ref={text} className="result-title reveal-text">
        {title}
      </p>
    </div>,
    document.body,
  )
}
