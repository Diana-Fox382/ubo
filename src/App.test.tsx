import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the placeholder screen', () => {
    const html = renderToString(<App />)
    expect(html).toContain('UBO')
    expect(html).toContain('Крутить')
    expect(html).toContain('версия')
  })
})
