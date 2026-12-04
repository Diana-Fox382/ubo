import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { unlockAudio } from './lib/sound'

// Offline support: caches the app and silently switches to a new version when one is deployed.
registerSW({ immediate: true })

// Browsers allow sound only after a tap: unlock it on the first touch anywhere
// (matters after a reload in the middle of a timer).
window.addEventListener('pointerdown', unlockAudio, { once: true, capture: true })

// Ask the browser not to clear our data under storage pressure (granted silently or ignored).
void navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
