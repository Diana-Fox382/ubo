import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import './styles/glass.css'
import App from './App.tsx'
import { playBubble, resumeOnRelease, unlockAudio } from './lib/sound'
import { getState } from './state/store'
import { installGlassPress } from './ui/glassPress'

// Offline support: caches the app and silently switches to a new version when one is deployed.
registerSW({ immediate: true })

// Browsers allow sound only after a tap: unlock it on the first touch anywhere
// (matters after a reload in the middle of a timer).
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true })
// An iPhone starts sound only once the finger is lifted (the first press's bubble waits for it).
document.addEventListener('pointerup', resumeOnRelease, true)

// Glass buttons press in and bubble, if sounds are on (docs/design/glass-style.md).
installGlassPress(document, { soundOn: () => getState().settings.soundOn, sound: playBubble })

// Ask the browser not to clear our data under storage pressure (granted silently or ignored).
void navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
