import { afterEach, describe, expect, it, vi } from 'vitest'
import { navigate } from './useRoute'

/** A tiny stand-in for the browser's address bar and history. */
function fakeWindow(initialHash: string) {
  const entries: { hash: string; state: unknown }[] = [{ hash: initialHash, state: null }]
  let index = 0
  let leftApp = false
  const win = {
    location: {
      get hash() {
        return entries[index].hash
      },
    },
    history: {
      get state() {
        return entries[index].state
      },
      pushState(state: unknown, _title: string, url: string) {
        entries.splice(index + 1)
        entries.push({ hash: url, state })
        index++
      },
      replaceState(state: unknown, _title: string, url: string) {
        entries[index] = { hash: url, state }
      },
      back() {
        if (index > 0) index--
        else leftApp = true
      },
    },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return true
    },
  }
  vi.stubGlobal('window', win)
  return { win, entries, leftApp: () => leftApp, index: () => index }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('navigate', () => {
  it('from the roulette: a tab is pushed, tabs replace each other, «home» goes back', () => {
    const w = fakeWindow('')
    navigate('tasks')
    navigate('zones')
    expect(w.win.location.hash).toBe('#/zones')
    expect(w.entries).toHaveLength(2)
    navigate('home')
    expect(w.index()).toBe(0)
    expect(w.leftApp()).toBe(false)
  })

  it('opened straight on a tab: switching tabs and going home never leaves the app', () => {
    const w = fakeWindow('#/settings')
    navigate('tasks')
    navigate('home')
    expect(w.leftApp()).toBe(false)
    expect(w.win.location.hash).toBe('#/')
    expect(w.entries).toHaveLength(1)
  })
})
