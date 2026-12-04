/**
 * Pressing glass (docs/design/glass-style.md, «Нажатие» and «Звук пузырька»): a glass button
 * or a tab-bar tab gets `.is-pressed` (it shrinks to 0.96, see src/styles/glass.css) from
 * `pointerdown` until `pointerup`, `pointerleave` or `pointercancel`, and bubbles on
 * `pointerdown` — or on Enter / Space from the keyboard. Unavailable buttons do neither.
 * One listener on the document serves every button, whenever it appears.
 */
export const PRESSABLE = 'button.glass, button.tab'

interface Options {
  /** Read at every press: the «Звуки» setting. */
  soundOn: () => boolean
  /** The bubble. */
  sound: () => void
}

const RELEASE = ['pointerup', 'pointerleave', 'pointercancel'] as const

function pressable(target: EventTarget | null): Element | null {
  const el = target as Element | null
  const btn = typeof el?.closest === 'function' ? el.closest(PRESSABLE) : null
  if (!btn) return null
  const disabled = btn.getAttribute('aria-disabled') === 'true' || (btn as HTMLButtonElement).disabled === true
  return disabled ? null : btn
}

/** Starts listening on `doc`; returns a function that stops it. */
export function installGlassPress(doc: Document, { soundOn, sound }: Options): () => void {
  const onDown = (e: Event) => {
    const btn = pressable(e.target)
    if (!btn) return
    btn.classList.add('is-pressed')
    const release = () => {
      btn.classList.remove('is-pressed')
      for (const type of RELEASE) btn.removeEventListener(type, release)
    }
    for (const type of RELEASE) btn.addEventListener(type, release)
    if (soundOn()) sound()
  }
  const onKey = (e: Event) => {
    const { key } = e as KeyboardEvent
    if ((key === 'Enter' || key === ' ') && pressable(e.target) && soundOn()) sound()
  }
  doc.addEventListener('pointerdown', onDown, true)
  doc.addEventListener('keydown', onKey, true)
  return () => {
    doc.removeEventListener('pointerdown', onDown, true)
    doc.removeEventListener('keydown', onKey, true)
  }
}
