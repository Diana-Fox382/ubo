import { FerrisWheel, House, ListTodo, Settings, Timer, type LucideIcon } from 'lucide-react'
import { formatCountdown, remainingMs, timerPhase } from '../domain/timer'
import { useNow } from '../hooks/useNow'
import { navigate, type Route } from '../hooks/useRoute'
import { useAppState } from '../state/store'

const TABS: { route: Route; Icon: LucideIcon; label: string }[] = [
  { route: 'home', Icon: FerrisWheel, label: 'Рулетка' },
  { route: 'tasks', Icon: ListTodo, label: 'Задачи' },
  { route: 'zones', Icon: House, label: 'Зоны' },
  { route: 'settings', Icon: Settings, label: 'Настройки' },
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
      {TABS.map(({ route: tab, Icon, label }) => {
        const ShownIcon = tab === 'home' && timer ? Timer : Icon
        return (
          <button
            key={tab}
            type="button"
            className={`nav-item${route === tab ? ' is-active' : ''}`}
            aria-current={route === tab ? 'page' : undefined}
            onClick={() => navigate(tab)}
          >
            <span className="nav-icon" aria-hidden="true">
              <ShownIcon size={21} strokeWidth={1.8} />
              {tab === 'tasks' && openTasks > 0 && <span className="nav-badge">{openTasks}</span>}
            </span>
            <span className="nav-label">{tab === 'home' ? homeLabel : label}</span>
          </button>
        )
      })}
    </nav>
  )
}
