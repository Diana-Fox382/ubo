import { describe, expect, it } from 'vitest'
import { minutesText, plural } from './plural'

describe('plural', () => {
  const forms: [string, string, string] = ['минута', 'минуты', 'минут']
  it.each([
    [1, 'минута'],
    [2, 'минуты'],
    [4, 'минуты'],
    [5, 'минут'],
    [11, 'минут'],
    [12, 'минут'],
    [14, 'минут'],
    [21, 'минута'],
    [22, 'минуты'],
    [25, 'минут'],
    [30, 'минут'],
    [101, 'минута'],
    [111, 'минут'],
  ])('%i → %s', (n, expected) => {
    expect(plural(n, forms)).toBe(expected)
  })
  it('minutesText rounds and handles tiny values', () => {
    expect(minutesText(30 * 60_000)).toBe('30 минут')
    expect(minutesText(61 * 60_000 + 20_000)).toBe('61 минута')
    expect(minutesText(20_000)).toBe('меньше минуты')
  })
})
