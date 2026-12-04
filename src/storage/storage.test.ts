import { describe, expect, it } from 'vitest'
import { addTask } from '../domain/actions'
import { createInitialState } from '../domain/seed'
import { STORAGE_KEY, loadState, normalizeState, saveState, type KeyValueStorage } from './storage'

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v
    },
  }
}

describe('storage', () => {
  it('first run: starts from the owner’s default zones', () => {
    const s = loadState(memoryStorage())
    expect(s.zones).toHaveLength(15)
  })

  it('saves and loads the same state', () => {
    const store = memoryStorage()
    const s = addTask(createInitialState(), 'Разобрать вещи на стуле', 1)
    expect(saveState(store, s)).toBe(true)
    expect(loadState(store)).toEqual(s)
  })

  it('keeps unreadable data aside instead of losing it', () => {
    const store = memoryStorage({ [STORAGE_KEY]: '{broken json' })
    const s = loadState(store, 42)
    expect(s.zones).toHaveLength(15)
    expect(store.data[`${STORAGE_KEY}.unreadable.42`]).toBe('{broken json')
  })

  it('fills settings added by newer versions and rejects foreign data', () => {
    const s = createInitialState()
    const old = { ...s, settings: { soundOn: false } }
    const loaded = normalizeState(JSON.parse(JSON.stringify(old)))!
    expect(loaded.settings).toMatchObject({ soundOn: false, vibrationOn: true, durationMin: 30, background: 'leaves' })
    expect(normalizeState({ hello: 'world' })).toBeNull()
    expect(normalizeState({ ...s, schemaVersion: 99 })).toBeNull()
    expect(normalizeState(null)).toBeNull()
  })

  it('keeps a known background and replaces an unknown one with the default', () => {
    const s = createInitialState()
    const withBg = (background: unknown) =>
      normalizeState(JSON.parse(JSON.stringify({ ...s, settings: { ...s.settings, background } })))!.settings.background
    expect(withBg('clover')).toBe('clover')
    expect(withBg('none')).toBe('none')
    expect(withBg('jungle')).toBe('leaves')
    expect(withBg(42)).toBe('leaves')
  })

  it('reports failure when the browser refuses to save', () => {
    const full: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(saveState(full, createInitialState())).toBe(false)
    expect(saveState(null, createInitialState())).toBe(false)
  })
})

describe('normalizeState drops malformed entries', () => {
  it('keeps only rooms, zones, parts and tasks with the required text fields', () => {
    const s = createInitialState()
    const raw = JSON.parse(JSON.stringify(s))
    raw.rooms.push({ id: 5 })
    raw.zones.push({ id: 'x', name: 'no room' })
    raw.zones[0].parts = [{ id: 'p', name: 'ok' }, { name: 'no id' }, 'junk']
    raw.tasks = [{ id: 't', text: 'ok', createdAt: 1 }, { id: 't2' }]
    const loaded = normalizeState(raw)!
    expect(loaded.rooms).toHaveLength(s.rooms.length)
    expect(loaded.zones).toHaveLength(s.zones.length)
    expect(loaded.zones[0].parts).toEqual([{ id: 'p', name: 'ok' }])
    expect(loaded.tasks.map((t) => t.id)).toEqual(['t'])
  })
})
