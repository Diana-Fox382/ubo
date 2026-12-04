import { describe, expect, it } from 'vitest'
import { formatBuildInfo } from './buildInfo'

describe('formatBuildInfo', () => {
  it('formats sha and UTC time', () => {
    expect(formatBuildInfo('1a2b3c4', '2026-12-04T09:05:00.000Z')).toBe(
      'версия 1a2b3c4 · 04.12.2026 09:05 UTC',
    )
  })

  it('falls back to sha only for an invalid date', () => {
    expect(formatBuildInfo('dev', 'not a date')).toBe('версия dev')
  })
})
