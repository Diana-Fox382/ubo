import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the roulette with one big button and the build label', () => {
    const html = renderToString(<App />)
    expect(html).toContain('Крутить')
    expect(html).toContain('Колесо зон уборки')
    expect(html).toContain('Книжная полка')
    expect(html).toContain('версия')
  })
})
