import { Check, Play, Plus, Trash2, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { addTask, completeTask, deleteTask, editTask, restoreTask, startCleaning } from '../domain/actions'
import type { Task } from '../domain/types'
import { navigate } from '../hooks/useRoute'
import { unlockAudio } from '../lib/sound'
import { update, useAppState } from '../state/store'

/** «Мои задачи»: one-off things to do, e.g. «разобрать вещи на стуле». */
export function TasksScreen() {
  const { tasks, timer, settings } = useAppState()
  const [text, setText] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tasks.filter((t) => t.doneAt === undefined)
  const done = tasks
    .filter((t) => t.doneAt !== undefined)
    .sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
    .slice(0, 30)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    update((s) => addTask(s, text, Date.now()))
    setText('')
  }

  const start = (task: Task) => {
    unlockAudio()
    update((s) => startCleaning(s, { kind: 'task', taskId: task.id }, settings.durationMin, Date.now()))
    navigate('home')
  }

  return (
    <div className="page">
      <h1 className="page-title">Мои задачи</h1>
      <form className="add-form" onSubmit={submit}>
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Например: разобрать вещи на стуле"
          aria-label="Новая задача"
          enterKeyHint="done"
          maxLength={200}
        />
        <button type="submit" className="btn btn-primary add-btn" disabled={!text.trim()}>
          <Plus size={18} aria-hidden="true" /> Добавить
        </button>
      </form>

      {open.length === 0 ? (
        <p className="note">
          Запиши то, что нужно сделать сейчас: «разобрать вещи на стуле», «вынести мусор». Задачи попадают в рулетку и
          выпадают чаще обычных зон — а можно запустить таймер прямо отсюда.
        </p>
      ) : (
        <ul className="list">
          {open.map((task) => (
            <li key={task.id} className="list-item">
              <div className="list-row">
                <button
                  type="button"
                  className="list-main"
                  onClick={() => setOpenId(openId === task.id ? null : task.id)}
                  aria-expanded={openId === task.id}
                >
                  {task.text}
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn-accent"
                  onClick={() => start(task)}
                  disabled={Boolean(timer)}
                  aria-label={`Начать: ${task.text}`}
                  title={timer ? 'Сначала закончи текущую уборку' : `Таймер на ${settings.durationMin} мин`}
                >
                  <Play size={22} fill="currentColor" aria-hidden="true" />
                </button>
              </div>
              {openId === task.id && (
                <TaskDetails
                  task={task}
                  onClose={() => setOpenId(null)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {timer && open.length > 0 && <p className="note small">Сейчас идёт уборка — новую задачу можно начать после неё.</p>}

      {done.length > 0 && (
        <details className="done-list">
          <summary>Сделанные ({done.length})</summary>
          <ul className="list">
            {done.map((task) => (
              <li key={task.id} className="list-item is-done">
                <div className="list-row">
                  <span className="list-main">{task.text}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => update((s) => restoreTask(s, task.id))}
                    aria-label={`Вернуть: ${task.text}`}
                  >
                    <Undo2 size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => update((s) => deleteTask(s, task.id))}
                    aria-label={`Удалить: ${task.text}`}
                  >
                    <Trash2 size={20} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function TaskDetails({ task, onClose }: { task: Task; onClose: () => void }) {
  const [value, setValue] = useState(task.text)
  return (
    <div className="details">
      <input
        className="input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => update((s) => editTask(s, task.id, value))}
        aria-label="Текст задачи"
        maxLength={200}
      />
      <div className="row">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            update((s) => completeTask(s, task.id, Date.now()))
            onClose()
          }}
        >
          <Check size={20} aria-hidden="true" /> Уже сделано
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            update((s) => deleteTask(s, task.id))
            onClose()
          }}
        >
          Удалить
        </button>
      </div>
    </div>
  )
}
