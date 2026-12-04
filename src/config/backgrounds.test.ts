import { describe, expect, it } from 'vitest'
import css from '../index.css?raw'
import { BACKGROUNDS, DEFAULT_BACKGROUND, backdropClass, isBackgroundId, photoClass } from './backgrounds'

const images = Object.keys(import.meta.glob('../assets/img/*.webp')).map((p) => p.replace('../', './'))

describe('backgrounds', () => {
  it('every photo has a CSS rule that points at a picture in the repo', () => {
    for (const b of BACKGROUNDS) {
      if (b.id === 'none') continue
      const rule = css.match(new RegExp(`\\.bg-${b.id}\\s*\\{([^}]*)\\}`))
      expect(rule, b.id).not.toBeNull()
      const url = rule![1].match(/--bg-photo:\s*url\('([^']+)'\)/)
      expect(url, b.id).not.toBeNull()
      expect(images).toContain(url![1])
    }
  })

  it('knows its ids and builds the backdrop class', () => {
    expect(isBackgroundId(DEFAULT_BACKGROUND)).toBe(true)
    expect(isBackgroundId('clover')).toBe(true)
    expect(isBackgroundId('jungle')).toBe(false)
    expect(isBackgroundId(undefined)).toBe(false)
    expect(backdropClass('none')).toBe('backdrop')
    expect(backdropClass('leaves')).toBe('backdrop has-photo bg-leaves')
    expect(photoClass('clover')).toBe('has-photo bg-clover')
    expect(photoClass('none')).toBe('')
  })
})
