import { formatBuildInfo } from './lib/buildInfo'

export default function App() {
  return (
    <main className="app">
      <h1 className="title">UBO</h1>
      <p className="subtitle">уборка-рулетка</p>

      <button className="spin" type="button" disabled aria-describedby="spin-note">
        Крутить
      </button>
      <p id="spin-note" className="note">
        Скоро здесь будет рулетка 🎡
      </p>

      <footer className="build">{formatBuildInfo(__APP_VERSION__, __BUILD_TIME__)}</footer>
    </main>
  )
}
