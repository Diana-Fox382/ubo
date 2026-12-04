import { Bell, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { DURATION_OPTIONS_MIN } from '../config/app'
import { BACKGROUNDS, photoClass } from '../config/backgrounds'
import { updateSettings } from '../domain/actions'
import { formatBuildInfo } from '../lib/buildInfo'
import { playChime, unlockAudio } from '../lib/sound'
import { END_VIBRATION, vibrate } from '../lib/vibrate'
import { lastSaveFailed, update, useAppState } from '../state/store'
import { Switch } from './Switch'

export function SettingsScreen() {
  const { settings, sessions } = useAppState()
  const [persisted, setPersisted] = useState<boolean | null>(null)

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null))
  }, [])

  const set = (patch: Partial<typeof settings>) => update((s) => updateSettings(s, patch))
  const hasWakeLock = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  return (
    <div className="page">
      <h1 className="page-title">Настройки</h1>

      <section className="card stack">
        <Switch
          label="Звук"
          hint="щелчки рулетки, сигнал после вращения и в конце таймера"
          checked={settings.soundOn}
          onChange={(soundOn) => {
            set({ soundOn })
            if (soundOn) {
              unlockAudio()
              playChime('result')
            }
          }}
        />
        <Switch
          label="Вибрация"
          hint="в конце таймера"
          checked={settings.vibrationOn}
          onChange={(vibrationOn) => {
            set({ vibrationOn })
            if (vibrationOn) vibrate(120)
          }}
        />
        <Switch
          label="Не гасить экран"
          hint={hasWakeLock ? 'пока идёт таймер' : 'этот браузер не умеет держать экран включённым'}
          checked={settings.keepScreenOn}
          onChange={(keepScreenOn) => set({ keepScreenOn })}
        />
        <div className="row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              unlockAudio()
              playChime('end')
              if (settings.vibrationOn) vibrate(END_VIBRATION)
            }}
          >
            <Bell size={20} aria-hidden="true" /> Проверить сигнал
          </button>
        </div>
      </section>

      <section className="card stack">
        <h2 className="card-title">Фон</h2>
        <div className="bg-options" role="radiogroup" aria-label="Фон">
          {BACKGROUNDS.map((b) => {
            const on = settings.background === b.id
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={on}
                className="bg-option"
                onClick={() => set({ background: b.id })}
              >
                <span className={`bg-thumb ${photoClass(b.id)}`.trim()} aria-hidden="true">
                  {on && (
                    <span className="bg-check">
                      <Check size={16} strokeWidth={3} />
                    </span>
                  )}
                </span>
                {b.label}
              </button>
            )
          })}
        </div>
      </section>

      <section className="card stack">
        <h2 className="card-title">Таймер по умолчанию</h2>
        <div className="chips" role="radiogroup" aria-label="Таймер по умолчанию">
          {DURATION_OPTIONS_MIN.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={settings.durationMin === m}
              className={`chip${settings.durationMin === m ? ' is-on' : ''}`}
              onClick={() => set({ durationMin: m })}
            >
              {m} мин
            </button>
          ))}
        </div>
        <p className="note small">Перед стартом длительность всегда можно поменять — последний выбор запоминается.</p>
      </section>

      <section className="card stack">
        <h2 className="card-title">Данные</h2>
        <p className="note small">
          Всё хранится только на этом телефоне, в браузере. Уборок записано: {sessions.length}.
          {persisted === true && ' Браузер обещал не удалять данные сам.'}
        </p>
        {lastSaveFailed() && (
          <p className="note small">Браузер не дал сохранить последние изменения — возможно, память переполнена.</p>
        )}
        <p className="note small">Резервная копия и перенос на другой телефон появятся на этапе M6.</p>
      </section>

      <p className="build">{formatBuildInfo(__APP_VERSION__, __BUILD_TIME__)}</p>
    </div>
  )
}
