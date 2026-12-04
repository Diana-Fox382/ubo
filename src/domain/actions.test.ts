import { describe, expect, it } from 'vitest'
import { MINUTE_MS } from '../config/app'
import {
  addPart,
  addRoom,
  addTask,
  addZone,
  cleanText,
  completeTask,
  deletePart,
  deleteRoom,
  deleteTask,
  deleteZone,
  editTask,
  extendCleaning,
  finishCleaning,
  pauseCleaning,
  renamePart,
  renameRoom,
  restoreTask,
  resumeCleaning,
  startCleaning,
  stopCleaningEarly,
  updateSettings,
  updateZone,
} from './actions'
import { createInitialState } from './seed'

const T0 = Date.UTC(2026, 11, 4, 12, 0)
const shelf = { kind: 'zone', zoneId: 'zone-bookshelf', partId: 'part-bookshelf-3' } as const

describe('cleaning session', () => {
  it('start remembers the chosen duration and stores a readable label', () => {
    const s = startCleaning(createInitialState(), shelf, 15, T0)
    expect(s.settings.durationMin).toBe(15)
    expect(s.timer?.label).toBe('Спальня · Книжная полка · Коробка 3')
    expect(s.timer?.segmentDurationMs).toBe(15 * MINUTE_MS)
  })

  it('does not start for a target that no longer exists', () => {
    const s0 = createInitialState()
    expect(startCleaning(s0, { kind: 'zone', zoneId: 'nope' }, 30, T0)).toBe(s0)
  })

  it('«Готово» records the session and marks zone and part as cleaned at the signal time', () => {
    let s = startCleaning(createInitialState(), shelf, 30, T0)
    s = finishCleaning(s, 'done', T0 + 50 * MINUTE_MS)
    expect(s.timer).toBeUndefined()
    expect(s.sessions).toHaveLength(1)
    expect(s.sessions[0]).toMatchObject({
      outcome: 'done',
      activeMs: 30 * MINUTE_MS,
      startedAt: T0,
      endedAt: T0 + 30 * MINUTE_MS,
      label: 'Спальня · Книжная полка · Коробка 3',
    })
    const zone = s.zones.find((z) => z.id === 'zone-bookshelf')!
    expect(zone.lastCleanedAt).toBe(T0 + 30 * MINUTE_MS)
    expect(zone.parts.find((p) => p.id === 'part-bookshelf-3')!.lastCleanedAt).toBe(T0 + 30 * MINUTE_MS)
    expect(zone.parts.find((p) => p.id === 'part-bookshelf-1')!.lastCleanedAt).toBeUndefined()
  })

  it('«Хватит на сегодня» counts too, with pauses, early stop and extra minutes', () => {
    let s = startCleaning(createInitialState(), { kind: 'zone', zoneId: 'zone-bed' }, 10, T0)
    s = pauseCleaning(s, T0 + 2 * MINUTE_MS)
    s = resumeCleaning(s, T0 + 4 * MINUTE_MS)
    // signal at T0 + 12 min; the owner asks for 5 more minutes at T0 + 13 min
    s = extendCleaning(s, T0 + 13 * MINUTE_MS, 5)
    s = stopCleaningEarly(s, T0 + 16 * MINUTE_MS)
    s = finishCleaning(s, 'enough', T0 + 20 * MINUTE_MS)
    expect(s.sessions[0].activeMs).toBe(13 * MINUTE_MS)
    expect(s.sessions[0].outcome).toBe('enough')
    expect(s.zones.find((z) => z.id === 'zone-bed')!.lastCleanedAt).toBe(T0 + 16 * MINUTE_MS)
  })

  it('own task: «Готово» closes it, «Хватит на сегодня» keeps it open', () => {
    let s = addTask(createInitialState(), 'Разобрать вещи на стуле', T0)
    const task = { kind: 'task', taskId: s.tasks[0].id } as const
    s = finishCleaning(startCleaning(s, task, 5, T0), 'enough', T0 + 5 * MINUTE_MS)
    expect(s.tasks[0].doneAt).toBeUndefined()
    s = finishCleaning(startCleaning(s, task, 5, T0 + DAY), 'done', T0 + DAY + 5 * MINUTE_MS)
    expect(s.tasks[0].doneAt).toBe(T0 + DAY + 5 * MINUTE_MS)
    expect(s.sessions).toHaveLength(2)
  })

  it('without a timer, finishing changes nothing', () => {
    const s0 = createInitialState()
    expect(finishCleaning(s0, 'done', T0)).toBe(s0)
    expect(pauseCleaning(s0, T0)).toBe(s0)
  })
})

const DAY = 24 * 60 * MINUTE_MS

describe('own tasks', () => {
  it('adds trimmed tasks and ignores blank ones', () => {
    let s = addTask(createInitialState(), '   ', T0)
    expect(s.tasks).toHaveLength(0)
    s = addTask(s, '  Помыть   кружки ', T0)
    expect(s.tasks[0]).toMatchObject({ text: 'Помыть кружки', createdAt: T0 })
  })
  it('edit, complete, restore, delete', () => {
    let s = addTask(createInitialState(), 'A', T0)
    const id = s.tasks[0].id
    s = editTask(s, id, 'B')
    expect(s.tasks[0].text).toBe('B')
    expect(editTask(s, id, '  ').tasks[0].text).toBe('B')
    s = completeTask(s, id, T0 + 1)
    expect(s.tasks[0].doneAt).toBe(T0 + 1)
    s = restoreTask(s, id)
    expect(s.tasks[0].doneAt).toBeUndefined()
    s = deleteTask(s, id)
    expect(s.tasks).toHaveLength(0)
  })
})

describe('rooms, zones and parts', () => {
  it('add / rename / delete a room with its zones', () => {
    let s = addRoom(createInitialState(), 'Балкон')
    const room = s.rooms.at(-1)!
    expect(room.name).toBe('Балкон')
    s = addZone(s, room.id, 'Цветы')
    expect(s.zones.at(-1)).toMatchObject({ roomId: room.id, name: 'Цветы', enabled: true, parts: [] })
    s = renameRoom(s, room.id, 'Лоджия')
    expect(s.rooms.at(-1)!.name).toBe('Лоджия')
    const zonesBefore = s.zones.length
    s = deleteRoom(s, room.id)
    expect(s.rooms.some((r) => r.id === room.id)).toBe(false)
    expect(s.zones).toHaveLength(zonesBefore - 1)
  })

  it('ignores blank names and unknown rooms', () => {
    const s0 = createInitialState()
    expect(addRoom(s0, ' ')).toBe(s0)
    expect(addZone(s0, 'no-room', 'X')).toBe(s0)
    expect(addZone(s0, 'room-bedroom', '')).toBe(s0)
  })

  it('updates a zone: name, hint, enabled', () => {
    let s = updateZone(createInitialState(), 'zone-bed', { name: '  Кровать и тумбочка ', hint: '', enabled: false })
    const bed = s.zones.find((z) => z.id === 'zone-bed')!
    expect(bed).toMatchObject({ name: 'Кровать и тумбочка', enabled: false })
    expect(bed.hint).toBeUndefined()
    s = updateZone(s, 'zone-bed', { name: '   ' })
    expect(s.zones.find((z) => z.id === 'zone-bed')!.name).toBe('Кровать и тумбочка')
    s = deleteZone(s, 'zone-bed')
    expect(s.zones.some((z) => z.id === 'zone-bed')).toBe(false)
  })

  it('add / rename / delete parts', () => {
    let s = addPart(createInitialState(), 'zone-wardrobe', 'Верхняя полка')
    const part = s.zones.find((z) => z.id === 'zone-wardrobe')!.parts[0]
    s = renamePart(s, 'zone-wardrobe', part.id, 'Антресоль')
    expect(s.zones.find((z) => z.id === 'zone-wardrobe')!.parts[0].name).toBe('Антресоль')
    s = deletePart(s, 'zone-wardrobe', part.id)
    expect(s.zones.find((z) => z.id === 'zone-wardrobe')!.parts).toHaveLength(0)
  })
})

describe('helpers', () => {
  it('cleanText trims, collapses spaces and limits length', () => {
    expect(cleanText('  a   b ')).toBe('a b')
    expect(cleanText('x'.repeat(100))).toHaveLength(80)
  })
  it('updateSettings merges', () => {
    const s = updateSettings(createInitialState(), { soundOn: false })
    expect(s.settings).toMatchObject({ soundOn: false, vibrationOn: true, durationMin: 30 })
  })
})
