/** The variants of the owner's glass (docs/design/glass-style.md, src/styles/glass.css). */
export interface GlassLook {
  /** Tinted: for panels and cards with text. The background still shows; nothing is blurred. */
  tinted?: boolean
  /** Thick frame: a second light line inside, for big panels. */
  frame?: boolean
  /** On: lit up (a selected chip, an active tab, a main action). */
  on?: boolean
}

export function glassClass({ tinted, frame, on }: GlassLook, className?: string): string {
  return ['glass', tinted && 'glass--tinted', frame && 'glass--frame', on && 'is-on', className]
    .filter(Boolean)
    .join(' ')
}
