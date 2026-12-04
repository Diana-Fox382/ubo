import { isBackgroundId } from '../config/backgrounds'
import { DEFAULT_SETTINGS, createInitialState } from '../domain/seed'
import { SCHEMA_VERSION, type AppState, type Settings } from '../domain/types'

/** Everything the app knows lives under this single localStorage key. */
export const STORAGE_KEY = 'ubo.state'

/** The subset of the Web Storage API we use (makes tests easy). */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}

function normalizeSettings(raw: unknown): Settings {
  const settings = { ...DEFAULT_SETTINGS, ...(isObject(raw) ? raw : {}) } as Settings
  if (!isBackgroundId(settings.background)) settings.background = DEFAULT_SETTINGS.background
  return settings
}

/**
 * Turns stored (or, later, imported) JSON into a valid state, filling in fields added
 * by newer app versions. Returns null if the data is not ours.
 */
export function normalizeState(raw: unknown): AppState | null {
  if (!isObject(raw) || raw.schemaVersion !== SCHEMA_VERSION) return null
  if (!Array.isArray(raw.rooms) || !Array.isArray(raw.zones)) return null
  const list = (x: unknown) => (Array.isArray(x) ? x.filter(isObject) : [])
  const hasText = (o: Record<string, unknown>, ...keys: string[]) => keys.every((k) => typeof o[k] === 'string')
  const zones = list(raw.zones)
    .filter((z) => hasText(z, 'id', 'roomId', 'name'))
    .map((z) => ({
      ...z,
      parts: list(z.parts).filter((p) => hasText(p, 'id', 'name')),
      enabled: z.enabled !== false,
    }))
  const state = {
    schemaVersion: SCHEMA_VERSION,
    rooms: list(raw.rooms).filter((r) => hasText(r, 'id', 'name')),
    zones,
    tasks: list(raw.tasks).filter((t) => hasText(t, 'id', 'text')),
    sessions: list(raw.sessions),
    settings: normalizeSettings(raw.settings),
    timer: isObject(raw.timer) ? raw.timer : undefined,
  }
  return state as unknown as AppState
}

/**
 * Loads the saved state. Unreadable data is never thrown away silently: it is kept
 * under a backup key, and the app starts fresh.
 */
export function loadState(storage: KeyValueStorage | null, now: number = Date.now()): AppState {
  if (!storage) return createInitialState()
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return createInitialState()
  }
  if (raw === null) return createInitialState()
  try {
    const state = normalizeState(JSON.parse(raw))
    if (state) return state
  } catch {
    // fall through to backup
  }
  try {
    storage.setItem(`${STORAGE_KEY}.unreadable.${now}`, raw)
  } catch {
    // nothing more we can do
  }
  return createInitialState()
}

/** Saves the state; returns false if the browser refused (e.g. storage full). */
export function saveState(storage: KeyValueStorage | null, state: AppState): boolean {
  if (!storage) return false
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
