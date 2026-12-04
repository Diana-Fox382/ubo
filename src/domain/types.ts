import type { BackgroundId } from '../config/backgrounds'

export type Id = string

export interface Room {
  id: Id
  name: string
}

/** A smaller piece of a zone, e.g. one box of the bookshelf. */
export interface Part {
  id: Id
  name: string
  lastCleanedAt?: number
}

export interface Zone {
  id: Id
  roomId: Id
  name: string
  /** Optional short tip shown with the zone, e.g. "заправить постель". */
  hint?: string
  parts: Part[]
  /** Disabled zones stay in the list but never come up in the roulette. */
  enabled: boolean
  /** When any part of the zone (or the zone itself) was last cleaned. */
  lastCleanedAt?: number
}

/** A one-off task the owner adds herself, e.g. "разобрать вещи на стуле". */
export interface Task {
  id: Id
  text: string
  createdAt: number
  doneAt?: number
}

export type Target = { kind: 'zone'; zoneId: Id; partId?: Id } | { kind: 'task'; taskId: Id }

/** "done" = «Готово», "enough" = «Хватит на сегодня». Both count. */
export type SessionOutcome = 'done' | 'enough'

/** One finished cleaning session (kept for history and, from M2, points). */
export interface Session {
  id: Id
  target: Target
  /** Name snapshot, so history still reads well after a zone is renamed or deleted. */
  label: string
  startedAt: number
  endedAt: number
  /** Time actually spent cleaning (pauses and time after the signal excluded). */
  activeMs: number
  outcome: SessionOutcome
}

/**
 * A running cleaning timer. Everything is stored as timestamps, so the remaining
 * time stays correct across screen lock, reloads and app updates.
 */
export interface ActiveTimer {
  target: Target
  label: string
  /** First start of this cleaning session. */
  sessionStartedAt: number
  /** Start of the current segment (the first one or an "Ещё 5 минут" extension). */
  segmentStartedAt: number
  segmentDurationMs: number
  /** Set while paused, and when stopped early. */
  pausedAt?: number
  /** Total paused time within the current segment. */
  pausedMs: number
  /** Active time from earlier segments of the same session. */
  priorActiveMs: number
  /** «Закончить раньше» was pressed. */
  stoppedEarly: boolean
}

export interface Settings {
  soundOn: boolean
  vibrationOn: boolean
  keepScreenOn: boolean
  /** Timer length used by default, in minutes; the last choice is remembered. */
  durationMin: number
  /** Background photo behind the app. */
  background: BackgroundId
}

export const SCHEMA_VERSION = 1

export interface AppState {
  schemaVersion: typeof SCHEMA_VERSION
  rooms: Room[]
  zones: Zone[]
  tasks: Task[]
  sessions: Session[]
  settings: Settings
  timer?: ActiveTimer
}
