import { describe, expect, it } from 'vitest'
import { DEFAULT_DURATION_MIN } from '../config/app'
import { createInitialState } from './seed'

describe('initial state', () => {
  const state = createInitialState()

  it('has the owner’s rooms and 15 zones', () => {
    expect(state.rooms.map((r) => r.name)).toEqual(['Спальня', 'Ванная', 'Гостиная-кухня', 'Коридор', 'Туалет'])
    expect(state.zones).toHaveLength(15)
  })

  it('every zone belongs to an existing room and ids are unique', () => {
    const roomIds = new Set(state.rooms.map((r) => r.id))
    expect(state.zones.every((z) => roomIds.has(z.roomId))).toBe(true)
    const ids = [...state.rooms, ...state.zones, ...state.zones.flatMap((z) => z.parts)].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('bookshelf and desk shelves have parts, bed has a hint', () => {
    const byName = (name: string) => state.zones.find((z) => z.name === name)!
    expect(byName('Книжная полка').parts).toHaveLength(7)
    expect(byName('Полки у компьютерного стола').parts).toHaveLength(5)
    expect(byName('Кровать').hint).toBe('заправить постель')
  })

  it('starts with a 30-minute timer and sound/vibration on', () => {
    expect(state.settings.durationMin).toBe(DEFAULT_DURATION_MIN)
    expect(DEFAULT_DURATION_MIN).toBe(30)
    expect(state.settings.soundOn && state.settings.vibrationOn).toBe(true)
  })

  it('returns independent copies', () => {
    const a = createInitialState()
    a.zones[0].name = 'changed'
    expect(createInitialState().zones[0].name).not.toBe('changed')
  })
})
