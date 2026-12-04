import { useState } from 'react'
import type { SessionOutcome } from '../domain/types'
import { celebrate } from '../lib/confetti'
import { minutesText } from '../lib/plural'
import { useAppState } from '../state/store'
import { ActiveSession } from './ActiveSession'
import { Roulette } from './Roulette'

function finishMessage(outcome: SessionOutcome, activeMs: number, isTask: boolean): string {
  const counted = `Засчитано: ${minutesText(activeMs)}.`
  if (outcome === 'enough') return `💛 На сегодня всё. ${counted} Спасибо себе!`
  if (isTask) return `🎉 Задача сделана! ${counted}`
  return `🎉 ${counted} Ты молодец!`
}

export function Home() {
  const state = useAppState()
  const [banner, setBanner] = useState<string | undefined>()

  if (state.timer) {
    return (
      <ActiveSession
        timer={state.timer}
        onFinished={(outcome, activeMs, isTask) => {
          setBanner(finishMessage(outcome, activeMs, isTask))
          if (outcome === 'done') celebrate()
        }}
      />
    )
  }
  return <Roulette banner={banner} onDismissBanner={() => setBanner(undefined)} />
}
