import { formatBuildInfo } from './lib/buildInfo'
import { Home } from './ui/Home'

export default function App() {
  return (
    <div className="app">
      <main className="screen">
        <Home />
      </main>
      <footer className="build">{formatBuildInfo(__APP_VERSION__, __BUILD_TIME__)}</footer>
    </div>
  )
}
