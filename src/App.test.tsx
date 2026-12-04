import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'
import { SettingsScreen } from './ui/SettingsScreen'
import { TasksScreen } from './ui/TasksScreen'
import { ZonesScreen } from './ui/ZonesScreen'

describe('App', () => {
  it('opens on the roulette with one big button and the bottom navigation', () => {
    const html = renderToString(<App />)
    expect(html).toContain('Крутить')
    expect(html).toContain('Колесо зон уборки')
    expect(html).toContain('Книжная полка')
    for (const tab of ['Рулетка', 'Задачи', 'Зоны', 'Настройки']) expect(html).toContain(tab)
  })

  it('renders the other screens', () => {
    expect(renderToString(<TasksScreen />)).toContain('разобрать вещи на стуле')
    const zones = renderToString(<ZonesScreen />)
    expect(zones).toContain('Формикарий')
    expect(zones).toContain('7 частей')
    const settings = renderToString(<SettingsScreen />)
    expect(settings).toContain('Не гасить экран')
    expect(settings).toContain('версия')
  })
})
