import { DEFAULT_DURATION_MIN } from '../config/app'
import { DEFAULT_BACKGROUND } from '../config/backgrounds'
import { SCHEMA_VERSION, type AppState, type Part, type Room, type Settings, type Zone } from './types'

/** Owner's rooms and zones (see docs/DECISIONS.md). Stable ids help future migrations. */
const ROOMS: Room[] = [
  { id: 'room-bedroom', name: 'Спальня' },
  { id: 'room-bathroom', name: 'Ванная' },
  { id: 'room-living-kitchen', name: 'Гостиная-кухня' },
  { id: 'room-hallway', name: 'Коридор' },
  { id: 'room-toilet', name: 'Туалет' },
]

function parts(prefix: string, names: string[]): Part[] {
  return names.map((name, i) => ({ id: `${prefix}-${i + 1}`, name }))
}

function zone(id: string, roomId: string, name: string, extra: Partial<Zone> = {}): Zone {
  return { id, roomId, name, parts: [], enabled: true, ...extra }
}

const ZONES: Zone[] = [
  zone('zone-computer-desk', 'room-bedroom', 'Стол за компьютером'),
  zone('zone-monitors', 'room-bedroom', 'Мониторы'),
  zone('zone-work-desk', 'room-bedroom', 'Рабочий стол'),
  zone('zone-bookshelf', 'room-bedroom', 'Книжная полка', {
    parts: parts('part-bookshelf', [
      'Коробка 1',
      'Коробка 2',
      'Коробка 3',
      'Коробка 4',
      'Коробка 5',
      'Коробка 6',
      'Над полкой',
    ]),
  }),
  zone('zone-bedroom-floor', 'room-bedroom', 'Пол'),
  zone('zone-windows', 'room-bedroom', 'Подоконники и окна'),
  zone('zone-wardrobe', 'room-bedroom', 'Шкаф'),
  zone('zone-bed', 'room-bedroom', 'Кровать', { hint: 'заправить постель' }),
  zone('zone-formicarium', 'room-bedroom', 'Формикарий'),
  zone('zone-pc-case', 'room-bedroom', 'Блок компьютера'),
  zone('zone-desk-shelves', 'room-bedroom', 'Полки у компьютерного стола', {
    parts: parts('part-desk-shelves', [
      'Верхняя левая',
      'Верхняя правая',
      'Нижняя левая',
      'Нижняя правая',
      'Задвигающийся шкафчик',
    ]),
  }),
  zone('zone-bathroom', 'room-bathroom', 'Ванная'),
  zone('zone-living-kitchen', 'room-living-kitchen', 'Гостиная-кухня'),
  zone('zone-hallway', 'room-hallway', 'Коридор'),
  zone('zone-toilet', 'room-toilet', 'Туалет'),
]

export const DEFAULT_SETTINGS: Settings = {
  soundOn: true,
  vibrationOn: true,
  keepScreenOn: true,
  durationMin: DEFAULT_DURATION_MIN,
  background: DEFAULT_BACKGROUND,
}

export function createInitialState(): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    rooms: structuredClone(ROOMS),
    zones: structuredClone(ZONES),
    tasks: [],
    sessions: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}
