/**
 * Pure state transitions. Every function returns a new state (or the same one if
 * nothing changes) and never mutates its input.
 */
import { EXTRA_MINUTES, MINUTE_MS } from '../config/app'
import { makeId } from './ids'
import { describeTarget, targetLabel } from './roulette'
import {
  extendTimer,
  pauseTimer,
  resumeTimer,
  segmentEndsAt,
  startTimer,
  stopEarly,
  totalActiveMs,
} from './timer'
import type { ActiveTimer, AppState, Id, Session, SessionOutcome, Settings, Target, Zone } from './types'

const MAX_NAME = 80
const MAX_TASK = 200

/** Trims, collapses spaces and limits length; returns "" for blank input. */
export function cleanText(text: string, max = MAX_NAME): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, max)
}

// ---------- cleaning timer ----------

export function startCleaning(state: AppState, target: Target, durationMin: number, now: number): AppState {
  const view = describeTarget(state, target)
  if (!view) return state
  return {
    ...state,
    settings: { ...state.settings, durationMin },
    timer: startTimer(target, targetLabel(view), durationMin * MINUTE_MS, now),
  }
}

function withTimer(state: AppState, fn: (t: ActiveTimer) => ActiveTimer): AppState {
  if (!state.timer) return state
  const timer = fn(state.timer)
  return timer === state.timer ? state : { ...state, timer }
}

export const pauseCleaning = (state: AppState, now: number) => withTimer(state, (t) => pauseTimer(t, now))
export const resumeCleaning = (state: AppState, now: number) => withTimer(state, (t) => resumeTimer(t, now))
export const stopCleaningEarly = (state: AppState, now: number) => withTimer(state, (t) => stopEarly(t, now))
export const extendCleaning = (state: AppState, now: number, minutes = EXTRA_MINUTES) =>
  withTimer(state, (t) => extendTimer(t, now, minutes * MINUTE_MS))

/** When the cleaning actually ended: pause/stop moment, the signal, or now — whichever came first. */
function activityEndedAt(t: ActiveTimer, now: number): number {
  if (t.pausedAt !== undefined) return t.pausedAt
  return Math.min(now, segmentEndsAt(t))
}

function markZoneCleaned(zones: Zone[], zoneId: Id, partId: Id | undefined, at: number): Zone[] {
  return zones.map((z) => {
    if (z.id !== zoneId) return z
    const parts = partId ? z.parts.map((p) => (p.id === partId ? { ...p, lastCleanedAt: at } : p)) : z.parts
    return { ...z, parts, lastCleanedAt: at }
  })
}

/**
 * «Готово» or «Хватит на сегодня»: both count. Records the session and marks the zone/part
 * as freshly cleaned. An own task is closed only by «Готово».
 */
export function finishCleaning(state: AppState, outcome: SessionOutcome, now: number): AppState {
  const t = state.timer
  if (!t) return state
  const endedAt = activityEndedAt(t, now)
  const session: Session = {
    id: makeId(),
    target: t.target,
    label: t.label,
    startedAt: t.sessionStartedAt,
    endedAt,
    activeMs: totalActiveMs(t, now),
    outcome,
  }
  const target = t.target
  let { zones, tasks } = state
  if (target.kind === 'zone') {
    zones = markZoneCleaned(zones, target.zoneId, target.partId, endedAt)
  } else if (outcome === 'done') {
    tasks = tasks.map((task) => (task.id === target.taskId ? { ...task, doneAt: endedAt } : task))
  }
  return { ...state, zones, tasks, sessions: [...state.sessions, session], timer: undefined }
}

// ---------- own tasks ----------

export function addTask(state: AppState, text: string, now: number): AppState {
  const clean = cleanText(text, MAX_TASK)
  if (!clean) return state
  return { ...state, tasks: [...state.tasks, { id: makeId(), text: clean, createdAt: now }] }
}

export function editTask(state: AppState, id: Id, text: string): AppState {
  const clean = cleanText(text, MAX_TASK)
  if (!clean) return state
  return { ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, text: clean } : t)) }
}

export function completeTask(state: AppState, id: Id, now: number): AppState {
  return { ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, doneAt: now } : t)) }
}

export function restoreTask(state: AppState, id: Id): AppState {
  return { ...state, tasks: state.tasks.map((t) => (t.id === id ? { ...t, doneAt: undefined } : t)) }
}

export function deleteTask(state: AppState, id: Id): AppState {
  return { ...state, tasks: state.tasks.filter((t) => t.id !== id) }
}

// ---------- rooms, zones, parts ----------

export function addRoom(state: AppState, name: string): AppState {
  const clean = cleanText(name)
  if (!clean) return state
  return { ...state, rooms: [...state.rooms, { id: makeId(), name: clean }] }
}

export function renameRoom(state: AppState, id: Id, name: string): AppState {
  const clean = cleanText(name)
  if (!clean) return state
  return { ...state, rooms: state.rooms.map((r) => (r.id === id ? { ...r, name: clean } : r)) }
}

/** Removes the room together with its zones. */
export function deleteRoom(state: AppState, id: Id): AppState {
  return {
    ...state,
    rooms: state.rooms.filter((r) => r.id !== id),
    zones: state.zones.filter((z) => z.roomId !== id),
  }
}

export function addZone(state: AppState, roomId: Id, name: string): AppState {
  const clean = cleanText(name)
  if (!clean || !state.rooms.some((r) => r.id === roomId)) return state
  const zone: Zone = { id: makeId(), roomId, name: clean, parts: [], enabled: true }
  return { ...state, zones: [...state.zones, zone] }
}

export type ZonePatch = Partial<Pick<Zone, 'name' | 'hint' | 'enabled'>>

export function updateZone(state: AppState, id: Id, patch: ZonePatch): AppState {
  const next: ZonePatch = { ...patch }
  if (patch.name !== undefined) {
    const clean = cleanText(patch.name)
    if (!clean) delete next.name
    else next.name = clean
  }
  if (patch.hint !== undefined) next.hint = cleanText(patch.hint) || undefined
  return { ...state, zones: state.zones.map((z) => (z.id === id ? { ...z, ...next } : z)) }
}

export function deleteZone(state: AppState, id: Id): AppState {
  return { ...state, zones: state.zones.filter((z) => z.id !== id) }
}

export function addPart(state: AppState, zoneId: Id, name: string): AppState {
  const clean = cleanText(name)
  if (!clean) return state
  return {
    ...state,
    zones: state.zones.map((z) =>
      z.id === zoneId ? { ...z, parts: [...z.parts, { id: makeId(), name: clean }] } : z,
    ),
  }
}

export function renamePart(state: AppState, zoneId: Id, partId: Id, name: string): AppState {
  const clean = cleanText(name)
  if (!clean) return state
  return {
    ...state,
    zones: state.zones.map((z) =>
      z.id === zoneId
        ? { ...z, parts: z.parts.map((p) => (p.id === partId ? { ...p, name: clean } : p)) }
        : z,
    ),
  }
}

export function deletePart(state: AppState, zoneId: Id, partId: Id): AppState {
  return {
    ...state,
    zones: state.zones.map((z) =>
      z.id === zoneId ? { ...z, parts: z.parts.filter((p) => p.id !== partId) } : z,
    ),
  }
}

// ---------- settings ----------

export function updateSettings(state: AppState, patch: Partial<Settings>): AppState {
  return { ...state, settings: { ...state.settings, ...patch } }
}
