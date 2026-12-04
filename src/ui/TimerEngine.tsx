import { useEffect, useRef } from 'react'
import { END_SOUND_GRACE_MS } from '../config/app'
import { segmentEndsAt, timerPhase } from '../domain/timer'
import { useNow } from '../hooks/useNow'
import { navigate } from '../hooks/useRoute'
import { useWakeLock } from '../hooks/useWakeLock'
import { cancelEndChime, endChimeCovered, playChime, scheduleEndChime } from '../lib/sound'
import { END_VIBRATION, vibrate } from '../lib/vibrate'
import { useAppState } from '../state/store'

/**
 * Always mounted (whatever tab is open): keeps the screen on, signals the end of the
 * timer with sound and vibration, and brings the owner back to the finish screen.
 */
export function TimerEngine() {
  const { timer, settings } = useAppState()
  const { soundOn, vibrationOn, keepScreenOn } = settings
  const now = useNow(500, Boolean(timer))
  const phase = timer ? timerPhase(timer, now) : 'none'
  const endsAt = timer ? segmentEndsAt(timer) : 0
  const stoppedEarly = timer?.stoppedEarly ?? false
  const running = phase === 'running'

  useWakeLock(keepScreenOn && running)

  // Best effort for a locked screen: put the end chime on the audio clock in advance.
  useEffect(() => {
    if (!running || !soundOn) return
    scheduleEndChime(endsAt)
    return () => cancelEndChime()
  }, [running, soundOn, endsAt])

  // Signal at the end — but not if it ended long ago while the app was asleep.
  const prevPhase = useRef(phase)
  useEffect(() => {
    const was = prevPhase.current
    prevPhase.current = phase
    if (was !== 'running' || phase !== 'finished' || stoppedEarly) return
    navigate('home')
    if (Date.now() - endsAt > END_SOUND_GRACE_MS) return
    if (soundOn && !endChimeCovered(endsAt)) playChime('end')
    if (vibrationOn) vibrate(END_VIBRATION)
  }, [phase, endsAt, soundOn, vibrationOn, stoppedEarly])

  return null
}
