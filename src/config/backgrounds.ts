/**
 * Background photos the owner picked (see docs/DECISIONS.md). The pictures themselves,
 * their crop and the dark veil over them live in index.css under `.bg-<id>`.
 */
export const BACKGROUNDS = [
  { id: 'leaves', label: 'Листья' },
  { id: 'clover', label: 'Клевер' },
  { id: 'none', label: 'Без фото' },
] as const

export type BackgroundId = (typeof BACKGROUNDS)[number]['id']

export const DEFAULT_BACKGROUND: BackgroundId = 'leaves'

export function isBackgroundId(x: unknown): x is BackgroundId {
  return BACKGROUNDS.some((b) => b.id === x)
}

/** Class names that put the photo (with its crop and veil) on an element. */
export function photoClass(id: BackgroundId): string {
  return id === 'none' ? '' : `has-photo bg-${id}`
}

/** Class names for the full-screen backdrop. */
export function backdropClass(id: BackgroundId): string {
  return `backdrop ${photoClass(id)}`.trim()
}
