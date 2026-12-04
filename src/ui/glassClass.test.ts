import { describe, expect, it } from 'vitest'
import { glassClass } from './glassClass'

describe('glassClass', () => {
  it('builds the classes of each variant', () => {
    expect(glassClass({})).toBe('glass')
    expect(glassClass({ tinted: true })).toBe('glass glass--tinted')
    expect(glassClass({ tinted: true, frame: true })).toBe('glass glass--tinted glass--frame')
    expect(glassClass({ on: true }, 'chip')).toBe('glass is-on chip')
  })
})
