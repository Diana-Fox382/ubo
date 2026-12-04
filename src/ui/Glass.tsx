import type { ComponentPropsWithRef, ElementType } from 'react'
import { glassClass, type GlassLook } from './glassClass'

type GlassProps<T extends ElementType> = GlassLook & {
  /** The element to render: a `div` by default; a `button` presses in and bubbles. */
  as?: T
  className?: string
} & Omit<ComponentPropsWithRef<T>, keyof GlassLook | 'as' | 'className'>

/**
 * One piece of transparent glass: plain (default), `tinted`, with a thick `frame`, and `on`.
 * As a button it presses in and bubbles (src/ui/glassPress.ts); `aria-disabled="true"` or
 * `disabled` make it unavailable; keyboard focus gets a light outline.
 */
export function Glass<T extends ElementType = 'div'>({ as, tinted, frame, on, className, ...rest }: GlassProps<T>) {
  const Tag: ElementType = as ?? 'div'
  const button = Tag === 'button' && !('type' in rest) ? { type: 'button' } : null
  return <Tag {...button} {...rest} className={glassClass({ tinted, frame, on }, className)} />
}
