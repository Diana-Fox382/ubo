import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  addPart,
  addRoom,
  addZone,
  deletePart,
  deleteRoom,
  deleteZone,
  renamePart,
  renameRoom,
  updateZone,
} from '../domain/actions'
import type { Room, Zone } from '../domain/types'
import { plural } from '../lib/plural'
import { update, useAppState } from '../state/store'

/** Rooms → zones → parts editor. Everything saves as you type (on leaving a field). */
export function ZonesScreen() {
  const { rooms, zones } = useAppState()
  const [openZone, setOpenZone] = useState<string | null>(null)
  const [newRoom, setNewRoom] = useState('')

  const submitRoom = (e: FormEvent) => {
    e.preventDefault()
    if (!newRoom.trim()) return
    update((s) => addRoom(s, newRoom))
    setNewRoom('')
  }

  return (
    <div className="page">
      <h1 className="page-title">Зоны</h1>
      <p className="note small">
        Выключенные зоны не выпадают в рулетке. Если у зоны есть части, рулетка берёт ту, которую дольше всех не
        разбирали.
      </p>

      {rooms.map((room) => (
        <RoomSection
          key={room.id}
          room={room}
          zones={zones.filter((z) => z.roomId === room.id)}
          openZone={openZone}
          setOpenZone={setOpenZone}
        />
      ))}

      <form className="add-form" onSubmit={submitRoom}>
        <input
          className="input"
          value={newRoom}
          onChange={(e) => setNewRoom(e.target.value)}
          placeholder="Новая комната"
          aria-label="Новая комната"
          maxLength={80}
        />
        <button type="submit" className="btn btn-secondary add-btn" disabled={!newRoom.trim()}>
          <Plus size={18} aria-hidden="true" /> Комната
        </button>
      </form>
    </div>
  )
}

interface RoomProps {
  room: Room
  zones: Zone[]
  openZone: string | null
  setOpenZone: (id: string | null) => void
}

function RoomSection({ room, zones, openZone, setOpenZone }: RoomProps) {
  const [newZone, setNewZone] = useState('')
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(room.name)

  const submitZone = (e: FormEvent) => {
    e.preventDefault()
    if (!newZone.trim()) return
    update((s) => addZone(s, room.id, newZone))
    setNewZone('')
  }

  return (
    <section className="room">
      <div className="room-head">
        {editing ? (
          <input
            className="input"
            value={name}
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              update((s) => renameRoom(s, room.id, name))
              setEditing(false)
            }}
            aria-label="Название комнаты"
            maxLength={80}
          />
        ) : (
          <h2 className="room-title">{room.name}</h2>
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            setName(room.name)
            setEditing(!editing)
          }}
          aria-label={`Переименовать: ${room.name}`}
        >
          <Pencil size={19} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => {
            const msg =
              zones.length > 0
                ? `Удалить комнату «${room.name}» и её зоны (${zones.length})?`
                : `Удалить комнату «${room.name}»?`
            if (window.confirm(msg)) update((s) => deleteRoom(s, room.id))
          }}
          aria-label={`Удалить: ${room.name}`}
        >
          <Trash2 size={19} aria-hidden="true" />
        </button>
      </div>

      <ul className="list">
        {zones.map((zone) => (
          <li key={zone.id} className={`list-item${zone.enabled ? '' : ' is-off'}`}>
            <div className="list-row">
              <button
                type="button"
                className="list-main"
                onClick={() => setOpenZone(openZone === zone.id ? null : zone.id)}
                aria-expanded={openZone === zone.id}
              >
                <span>{zone.name}</span>
                <span className="list-sub">
                  {[
                    zone.parts.length > 0 &&
                      `${zone.parts.length} ${plural(zone.parts.length, ['часть', 'части', 'частей'])}`,
                    zone.hint,
                    !zone.enabled && 'выключена',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={zone.enabled}
                aria-label={`${zone.name}: ${zone.enabled ? 'в рулетке' : 'выключена'}`}
                className={`switch${zone.enabled ? ' is-on' : ''}`}
                onClick={() => update((s) => updateZone(s, zone.id, { enabled: !zone.enabled }))}
              >
                <span className="switch-knob" />
              </button>
            </div>
            {openZone === zone.id && <ZoneEditor zone={zone} onDeleted={() => setOpenZone(null)} />}
          </li>
        ))}
      </ul>

      <form className="add-form" onSubmit={submitZone}>
        <input
          className="input"
          value={newZone}
          onChange={(e) => setNewZone(e.target.value)}
          placeholder={`Новая зона: ${room.name.toLowerCase()}`}
          aria-label={`Новая зона в комнате ${room.name}`}
          maxLength={80}
        />
        <button type="submit" className="btn btn-secondary add-btn" disabled={!newZone.trim()}>
          <Plus size={18} aria-hidden="true" /> Зона
        </button>
      </form>
    </section>
  )
}

function ZoneEditor({ zone, onDeleted }: { zone: Zone; onDeleted: () => void }) {
  const [name, setName] = useState(zone.name)
  const [hint, setHint] = useState(zone.hint ?? '')
  const [newPart, setNewPart] = useState('')

  const submitPart = (e: FormEvent) => {
    e.preventDefault()
    if (!newPart.trim()) return
    update((s) => addPart(s, zone.id, newPart))
    setNewPart('')
  }

  return (
    <div className="details">
      <label className="field">
        <span className="field-label">Название</span>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => update((s) => updateZone(s, zone.id, { name }))}
          maxLength={80}
        />
      </label>
      <label className="field">
        <span className="field-label">Подсказка (необязательно)</span>
        <input
          className="input"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          onBlur={() => update((s) => updateZone(s, zone.id, { hint }))}
          placeholder="например: заправить постель"
          maxLength={80}
        />
      </label>

      <div className="field">
        <span className="field-label">Части</span>
        {zone.parts.length === 0 && <p className="note small">Нет частей — зона убирается целиком.</p>}
        {zone.parts.map((part) => (
          <PartRow key={part.id} zoneId={zone.id} partId={part.id} name={part.name} />
        ))}
        <form className="add-form" onSubmit={submitPart}>
          <input
            className="input"
            value={newPart}
            onChange={(e) => setNewPart(e.target.value)}
            placeholder="Новая часть, например: верхняя полка"
            aria-label="Новая часть"
            maxLength={80}
          />
          <button type="submit" className="btn btn-secondary add-btn" disabled={!newPart.trim()}>
            <Plus size={18} aria-hidden="true" /> Часть
          </button>
        </form>
      </div>

      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => {
          if (window.confirm(`Удалить зону «${zone.name}»?`)) {
            update((s) => deleteZone(s, zone.id))
            onDeleted()
          }
        }}
      >
        <Trash2 size={19} aria-hidden="true" /> Удалить зону
      </button>
    </div>
  )
}

function PartRow({ zoneId, partId, name }: { zoneId: string; partId: string; name: string }) {
  const [value, setValue] = useState(name)
  return (
    <div className="part-row">
      <input
        className="input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => update((s) => renamePart(s, zoneId, partId, value))}
        aria-label="Название части"
        maxLength={80}
      />
      <button
        type="button"
        className="icon-btn"
        onClick={() => update((s) => deletePart(s, zoneId, partId))}
        aria-label={`Удалить часть: ${name}`}
      >
        <X size={19} aria-hidden="true" />
      </button>
    </div>
  )
}
