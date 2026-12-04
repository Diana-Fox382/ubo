import { useSyncExternalStore } from 'react'

/** `glass` is the showcase of the new glass (opened by its address, not from the tab bar). */
export type Route = 'home' | 'tasks' | 'zones' | 'settings' | 'glass'

const HASH: Record<Route, string> = {
  home: '#/',
  tasks: '#/tasks',
  zones: '#/zones',
  settings: '#/settings',
  glass: '#/glass',
}

function parse(hash: string): Route {
  const found = (Object.keys(HASH) as Route[]).find((r) => HASH[r] === hash)
  return found ?? 'home'
}

const EVENT = 'ubo:route'

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb)
  window.addEventListener('hashchange', cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener('hashchange', cb)
    window.removeEventListener(EVENT, cb)
  }
}

const getRoute = () => parse(window.location.hash)

/**
 * Tabs live in the address (#/tasks …) so Android's back gesture works:
 * from any tab «Назад» returns to the roulette, from the roulette it leaves the app.
 */
export function navigate(to: Route): void {
  const from = getRoute()
  if (to === from) return
  if (to === 'home') {
    if ((window.history.state as { ubo?: boolean } | null)?.ubo) window.history.back()
    else window.history.replaceState(null, '', HASH.home)
  } else if (from === 'home') {
    window.history.pushState({ ubo: true }, '', HASH[to])
  } else {
    // Between tabs: keep the entry's mark as is. Opened straight on a tab (a bookmark,
    // a restored page), there is no roulette entry below, so «back» must not be used.
    window.history.replaceState(window.history.state, '', HASH[to])
  }
  window.dispatchEvent(new Event(EVENT))
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, getRoute, () => 'home' as Route)
}
