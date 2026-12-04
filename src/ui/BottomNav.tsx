import { remainingMs, timerPhase, formatCountdown } from '../domain/timer'
import { useNow } from '../hooks/useNow'
import { navigate, type Route } from '../hooks/useRoute'
import { useAppState } from '../state/store'

const TABS: { route: Route; icon: string; label: string }[] = [
  { route: 'home', icon: '🎡', label: 'Рулетка' },
  { route: 'tasks', icon: '✏️', label: 'Задачи' },
  { route: 'zones', icon: '🏠', label: 'Зоны' },
  { route: 'settings', icon: '⚙️', label: 'Настройки' },
]

export function BottomNav({ route }: { route: Route }) {
  const { timer, tasks } = useAppState()
  const now = useNow(1000, Boolean(timer) && route !== 'home')
  const openTasks = tasks.filter((t) => t.doneAt === undefined).length
  let homeLabel = 'Рулетка'
  if (timer && route !== 'home') {
    homeLabel = timerPhase(timer, now) === 'finished' ? 'Время!' : formatCountdown(remainingMs(timer, now))
  }
  return (
    <nav className="nav" aria-label="Разделы">
      {TABS.map((tab) => (
        <button
          key={tab.route}
          type="button"
          className={`nav-item${route === tab.route ? ' is-active' : ''}`}
          aria-current={route === tab.route ? 'page' : undefined}
          onClick={() => navigate(tab.route)}
        >
          <span className="nav-icon" aria-hidden="true">
            {tab.route === 'home' && timer ? '⏱️' : tab.icon}
            {tab.route === 'tasks' && openTasks > 0 && <span className="nav-badge">{openTasks}</span>}
          </span>
          <span className="nav-label">{tab.route === 'home' ? homeLabel : tab.label}</span>
        </button>
      ))}
    </nav>
  )
}
