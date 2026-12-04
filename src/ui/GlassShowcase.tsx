import { ArrowLeft } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { updateSettings } from '../domain/actions'
import { navigate } from '../hooks/useRoute'
import { update, useAppState } from '../state/store'
import '../styles/glass-showcase.css'
import { Glass } from './Glass'

/** The reference's own icons (docs/design/glass-reference.html): 24×24, drawn by the .ic stroke. */
const ICONS = {
  camera: (
    <>
      <path d="M4 8.5h3.2l1.6-2.5h6.4l1.6 2.5H20V19H4z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="8.8" cy="8.8" r="1.3" />
        <circle cx="15.2" cy="8.8" r="1.3" />
        <circle cx="12" cy="12" r="1.3" />
        <circle cx="8.8" cy="15.2" r="1.3" />
        <circle cx="15.2" cy="15.2" r="1.3" />
      </g>
    </>
  ),
  timer: (
    <>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 13.5V10M9.5 3.5h5M18.5 6.5l-1.2 1.2" />
    </>
  ),
  star: <path d="M12 3.8l2.45 5 5.5.8-3.98 3.88.94 5.47L12 16.36l-4.91 2.59.94-5.47L4.05 9.6l5.5-.8z" />,
  home: <path d="M4 11.2 12 4.5l8 6.7V20h-5.2v-5.6H9.2V20H4z" />,
  moon: <path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z" />,
  sound: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
} satisfies Record<string, ReactNode>

type IconName = keyof typeof ICONS

function Ic({ name }: { name: IconName }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

const PANEL: { icon: IconName; label: string }[] = [
  { icon: 'camera', label: 'Фото' },
  { icon: 'dice', label: 'Рулетка' },
  { icon: 'timer', label: 'Таймер' },
  { icon: 'star', label: 'Награды' },
]

const CHIPS = ['5 мин', '10 мин', '15 мин', '25 мин']

const TABS: { icon: IconName; label: string }[] = [
  { icon: 'home', label: 'Главная' },
  { icon: 'dice', label: 'Рулетка' },
  { icon: 'camera', label: 'Фото' },
  { icon: 'star', label: 'Награды' },
]

/** Each tile adds one layer to the one before it (the classes switch layers off). */
const STEPS: { off: string; label: string }[] = [
  { off: 'no-dark no-rim no-bottom no-spec no-glow', label: '1 · основа' },
  { off: 'no-rim no-bottom no-spec no-glow', label: '2 · тёмный край' },
  { off: 'no-bottom no-spec no-glow', label: '3 · светлый кант' },
  { off: 'no-spec no-glow', label: '4 · свет у дна' },
  { off: 'no-glow', label: '5 · блики' },
  { off: '', label: '6 · отсвет и тень' },
]

/**
 * The glass showcase (#/glass): the reference's example screen, its layers step by step and
 * the button states — on the app's own background, to check against docs/design/glass-reference.png.
 */
export function GlassShowcase() {
  const { soundOn } = useAppState().settings
  const [toggled, setToggled] = useState([true, false, false, true])
  const [chip, setChip] = useState(1)
  const [tab, setTab] = useState(0)

  return (
    <div className="gs">
      <div className="gs-top">
        <Glass as="button" className="gs-pill" onClick={() => navigate('home')}>
          <ArrowLeft className="ic" aria-hidden="true" />В приложение
        </Glass>
      </div>

      <section className="gs-screen" aria-label="Пример экрана">
        <p className="gs-date">Пятница, 4 декабря</p>
        <h1 className="gs-title">Сегодня</h1>

        <div className="gs-grid2">
          {/* A big panel: tinted glass with a thick frame. */}
          <Glass tinted frame className="gs-panel">
            {PANEL.map((b, i) => (
              <Glass
                key={b.label}
                as="button"
                on={toggled[i]}
                className="gs-round"
                aria-pressed={toggled[i]}
                aria-label={b.label}
                onClick={() => setToggled((t) => t.map((v, j) => (j === i ? !v : v)))}
              >
                <Ic name={b.icon} />
              </Glass>
            ))}
          </Glass>

          <Glass tinted frame className="gs-meter">
            <span className="gs-label">Сделано сегодня</span>
            <div>
              <div className="gs-big">
                3 <small>из 5</small>
              </div>
              <div className="gs-bar">
                <i />
              </div>
            </div>
          </Glass>
        </div>

        <Glass as="section" tinted frame className="gs-card">
          <span className="gs-label">Задание из рулетки</span>
          <h3>Разобрать рабочий стол</h3>
          <p>10 минут · начни с одной стопки бумаг</p>
          <div className="gs-row">
            <Glass as="button" on className="gs-pill">
              <Ic name="play" />
              Начать
            </Glass>
            <Glass as="button" className="gs-pill">
              <Ic name="dice" />
              Крутить ещё
            </Glass>
          </div>
        </Glass>

        <div className="gs-chips" role="group" aria-label="Длительность">
          {CHIPS.map((c, i) => (
            <Glass
              key={c}
              as="button"
              on={i === chip}
              className="gs-chip"
              aria-pressed={i === chip}
              onClick={() => setChip(i)}
            >
              {c}
            </Glass>
          ))}
        </div>

        <Glass tinted className="gs-reward">
          <Glass as="span" on className="gs-round">
            <Ic name="star" />
          </Glass>
          <div>
            <div className="gs-r-title">Ещё 2 задания до награды</div>
            <div className="gs-label">Уборок за неделю: 3</div>
          </div>
        </Glass>

        {/* Tabs: only the active one is glass. */}
        <Glass as="nav" tinted className="gs-tabbar" aria-label="Разделы">
          {TABS.map((t, i) =>
            i === tab ? (
              <Glass key={t.label} as="button" on className="tab" aria-pressed="true" aria-label={t.label}>
                <Ic name={t.icon} />
              </Glass>
            ) : (
              <button
                key={t.label}
                type="button"
                className="tab"
                aria-pressed="false"
                aria-label={t.label}
                onClick={() => setTab(i)}
              >
                <Ic name={t.icon} />
              </button>
            ),
          )}
        </Glass>
      </section>

      <section className="gs-side">
        {/* Text goes on tinted glass (glass-style.md, 6.3); the layer tiles stand right on the background. */}
        <Glass tinted className="gs-text">
          <h2 className="gs-side-title">Витрина стекла</h2>
          <p className="gs-note">
            Стекло прозрачное: фон под ним не размывается, эффект держится на краях и свете. Нажми на кнопку — она
            мягко вдавливается и булькает, как пузырёк. Кнопки, чипы и вкладки переключаются. Всё как в эталоне, только
            цвета наши, зелёные.
          </p>
          <div className="gs-sound-row">
            <Glass
              as="button"
              on={soundOn}
              className="gs-pill"
              aria-pressed={soundOn}
              onClick={() => update((s) => updateSettings(s, { soundOn: !s.settings.soundOn }))}
            >
              <Ic name="sound" />
              Звуки
            </Glass>
            <p className="gs-hint">
              Общий переключатель звуков приложения. На iPhone в беззвучном режиме звука не будет — так и должно быть.
            </p>
          </div>
        </Glass>

        <Glass tinted className="gs-text">
          <h2 className="gs-h2">Слои по шагам</h2>
          <p className="gs-hint">
            Каждая плитка добавляет к предыдущей один слой. Сама основа почти невидима — стекло «появляется» только с
            краями и светом. Размытия нет ни на одном шаге.
          </p>
        </Glass>
        <div className="gs-band">
          <div className="gs-steps">
            {STEPS.map((s) => (
              <div key={s.label} className="gs-step">
                <Glass className={`gs-tile ${s.off}`.trim()}>
                  <Ic name="moon" />
                </Glass>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <Glass tinted className="gs-text">
          <h2 className="gs-h2">Состояния кнопки</h2>
        </Glass>
        <div className="gs-band">
          <div className="gs-states">
            <div className="gs-step">
              <Glass as="button" className="gs-round" aria-label="Обычная">
                <Ic name="timer" />
              </Glass>
              <span>обычная</span>
            </div>
            <div className="gs-step">
              <Glass as="button" on className="gs-round" aria-label="Включена">
                <Ic name="timer" />
              </Glass>
              <span>включена</span>
            </div>
            <div className="gs-step">
              <Glass as="span" className="gs-round is-pressed" aria-hidden="true">
                <Ic name="timer" />
              </Glass>
              <span>нажата</span>
            </div>
            <div className="gs-step">
              <Glass as="button" className="gs-round" aria-disabled="true" aria-label="Недоступна">
                <Ic name="timer" />
              </Glass>
              <span>недоступна</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
