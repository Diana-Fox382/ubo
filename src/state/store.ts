import { useSyncExternalStore } from 'react'
import type { AppState } from '../domain/types'
import { STORAGE_KEY, loadState, saveState, type KeyValueStorage } from '../storage/storage'

/** Tiny global store: one AppState, saved to localStorage after every change. */

function browserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null // e.g. storage disabled by the browser
  }
}

const storage = browserStorage()
let state: AppState = loadState(storage)
const listeners = new Set<() => void>()
let saveFailed = false

function emit() {
  for (const listener of listeners) listener()
}

export function getState(): AppState {
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Applies a pure transition and saves the result. */
export function update(fn: (s: AppState) => AppState): void {
  const next = fn(state)
  if (next === state) return
  state = next
  saveFailed = !saveState(storage, state)
  emit()
}

/** True if the last save was refused by the browser (shown as a gentle warning). */
export function lastSaveFailed(): boolean {
  return saveFailed
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState)
}

// Another tab/window of the app changed the data: pick it up instead of overwriting it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY) return
    state = loadState(storage)
    emit()
  })
}
