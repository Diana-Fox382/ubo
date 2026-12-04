import { backdropClass } from './config/backgrounds'
import { useRoute } from './hooks/useRoute'
import { useAppState } from './state/store'
import { BottomNav } from './ui/BottomNav'
import { GlassShowcase } from './ui/GlassShowcase'
import { Home } from './ui/Home'
import { SettingsScreen } from './ui/SettingsScreen'
import { TasksScreen } from './ui/TasksScreen'
import { TimerEngine } from './ui/TimerEngine'
import { ZonesScreen } from './ui/ZonesScreen'

export default function App() {
  const route = useRoute()
  const { background } = useAppState().settings
  return (
    <div className="app">
      <div className={backdropClass(background)} aria-hidden="true" />
      <main className="screen">
        {route === 'home' && <Home />}
        {route === 'tasks' && <TasksScreen />}
        {route === 'zones' && <ZonesScreen />}
        {route === 'settings' && <SettingsScreen />}
        {route === 'glass' && <GlassShowcase />}
      </main>
      {route !== 'glass' && <BottomNav route={route} />}
      <TimerEngine />
    </div>
  )
}
