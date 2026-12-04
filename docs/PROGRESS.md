# PROGRESS — журнал работы

Только дописывать в конец. Формат: дата/время UTC, ветка, что сделано, файлы, команды/тесты и результат, коммит, следующий шаг.

---

## 2026-12-04 ~10:00 UTC — ветка `claude/zen-cori-28k0nc`

- Сделано: созданы файлы протокола; ТЗ сохранено в docs/SPEC.md слово в слово; план этапов в HANDOFF.md.
- Файлы: CLAUDE.md, README.md, docs/SPEC.md, docs/HANDOFF.md, docs/PROGRESS.md, docs/DECISIONS.md, docs/SOURCES.md.
- Проверки: репозиторий публичный (GitHub Pages доступен бесплатно), ветка main не защищена.
  Кода и тестов ещё нет — тесты не запускались.
- Коммит: см. `git log` (запись «docs: add project protocol files and spec»).
- Следующий шаг: показать план владелице, задать ≤5 вопросов, после «ок» — M0.

## 2026-12-04 10:25 UTC — ветка `claude/zen-cori-28k0nc` — M0 (каркас)

- Сделано: ответы владелицы и новые задачи записаны (SPEC.md «Изменения требований», DECISIONS.md);
  план этапов перестроен (M1 + свои задачи, M4 + OpenAI-совместимые API, новый M5 — генератор приятностей, доводка → M6).
  Создан проект Vite 8 + React 19 + TS 7, vite-plugin-pwa (манифест, иконки, service worker), Vitest,
  тёмная заглушка с меткой версии, workflow деплоя на GitHub Pages.
- Файлы: package.json, package-lock.json, vite.config.ts, tsconfig*.json, .oxlintrc.json, .gitignore, index.html,
  src/{main.tsx,App.tsx,App.test.tsx,index.css,globals.d.ts,lib/buildInfo.ts,lib/buildInfo.test.ts},
  public/{favicon.svg,*.png}, scripts/gen-icons.cjs, .github/workflows/deploy.yml, CLAUDE.md, README.md, docs/*.
- Команды: `npm test` → 2 файла, 3 теста, все прошли; `npm run lint` → без замечаний; `npm run build` → ок
  (PWA: 15 файлов в precache); `vite preview` + Playwright (iPhone 13) → страница рисуется, ошибок в консоли нет, SW зарегистрирован.
- Коммит: «feat: M0 scaffold with PWA, tests and Pages deploy» (хеш — в `git log`).
- Следующий шаг: проверить деплой на Pages, чек-лист M0 владелице.

## 2026-12-04 10:35 UTC — ветка `claude/zen-cori-28k0nc` — M0 (деплой)

- Сделано: ветка слита в main (fast-forward, d430860). Первый запуск «Deploy to GitHub Pages» (run 47314880008):
  `npm ci`, `npm test`, `npm run build` на GitHub — ок; `actions/configure-pages` — ошибка «Get Pages site failed… Not Found»:
  Pages в репозитории не включён. Попытка включить через `gh api POST repos/…/pages` → 403 от прокси среды.
  В workflow добавлен `paths-ignore` (docs/**, *.md), чтобы коммиты только с документами не пересобирали приложение.
- Файлы: .github/workflows/deploy.yml, docs/HANDOFF.md, docs/PROGRESS.md.
- Команды: `npm test` → 3/3 ок (локально и в Actions).
- Коммит: «ci: skip deploy for docs-only commits; record Pages setup step» (хеш — в `git log`).
- Следующий шаг: владелица включает Pages → перезапуск публикации → проверка ссылки → чек-лист M0.

## 2026-12-04 10:34 UTC — ветка `claude/zen-cori-28k0nc` — новая сессия, ответы владелицы

- Начало сессии по протоколу: дерево чистое, main = ветка = 29f20b0, `npm test` → 3/3 ок.
  Pages по-прежнему не включены (`has_pages: false`).
- Поправка к журналу: время у записей выше указано на глаз; с этой записи — по `date -u`.
- Записаны ответы: «каждые 5 уборок», «рабочий стол» — отдельный стол, телефон — Android;
  решения по устройству M1 — в DECISIONS.md.
- Файлы: docs/DECISIONS.md, docs/HANDOFF.md, docs/PROGRESS.md.
- Следующий шаг: M1, шаг 1 — модель данных, стартовые зоны, взвешенный выбор, математика таймера, хранилище + тесты.

## 2026-12-04 10:38 UTC — ветка `claude/zen-cori-28k0nc` — M1, шаг 1 (логика)

- Сделано: модель данных (комнаты → зоны → части, свои задачи, уборки, настройки, таймер), стартовые зоны владелицы,
  взвешенный выбор (давность, задачи ×3, «Перекрутить» без повтора, самая давняя часть), геометрия честного колеса,
  таймер по отметкам времени (пауза, «Закончить раньше», «Ещё 5 минут»), чистые функции изменения состояния,
  хранилище в localStorage с версией схемы и бэкапом нечитаемых данных.
- Файлы: src/config/app.ts, src/domain/{types,ids,seed,roulette,timer,actions}.ts (+ тесты), src/storage/storage.ts (+ тест).
- Команды: `npm test` → 7 файлов, 53 теста, все прошли; `tsc -b` → ок; `npm run lint` → ок; `npm run build` → ок.
- Коммит: «feat(m1): domain model, weighted roulette, timestamp timer, storage» (хеш — в `git log`).
- Следующий шаг: M1, шаг 2 — хранилище состояния в React + главный экран (колесо, вращение, карточка результата, таймер, финал).

## 2026-12-04 10:45 UTC — ветка `claude/zen-cori-28k0nc` — M1, шаг 2 (главный экран)

- Сделано: глобальное состояние (useSyncExternalStore + сохранение в localStorage, синхронизация между вкладками);
  главный экран: честное колесо (секторы по шансу, подписи у края), «Крутить» → карточка (комната, зона, часть, подсказка,
  5/10/15/30 мин) → «Поехали!» / «Перекрутить»; таймер с кольцом, паузой и «Закончить раньше»; финал
  «Готово / Ещё 5 минут / Хватит на сегодня»; баннер «Засчитано…», конфетти (canvas-confetti), звуки WebAudio
  (сигнал конца заранее ставится на аудио-часы — шанс прозвучать при заблокированном экране), вибрация, Wake Lock.
- Файлы: src/state/store.ts, src/ui/{Home,Roulette,Wheel,ResultCard,ActiveSession,ProgressRing}.tsx,
  src/hooks/{useNow,useWakeLock}.ts, src/lib/{sound,vibrate,confetti,plural}.ts (+ plural.test.ts), src/index.css, src/App.tsx.
- Команды: `npm test` → 8 файлов, 67 тестов ок; `tsc -b`, `npm run lint`, `npm run build` → ок.
  Playwright (Pixel 7, подменённые часы): вращение → «Книжная полка → Коробка 1», таймер 10 мин, пауза 2 мин не съела время,
  перезагрузка посреди таймера — время верное, «Ещё 5 минут» → 15 мин, «Готово» → уборка записана, баннер, ошибок в консоли нет.
- Коммит: «feat(m1): roulette home screen with wheel, timer and finish flow» (хеш — в `git log`).
- Следующий шаг: M1, шаг 3 — нижняя панель, «Задачи», «Зоны» (редактор), «Настройки».

## 2026-12-04 10:48 UTC — ветка `claude/zen-cori-28k0nc` — M1, шаг 3 (задачи, зоны, настройки)

- Сделано: нижняя панель (Рулетка / Задачи / Зоны / Настройки; адреса `#/…`, «Назад» с любой вкладки → рулетка;
  во время таймера на первой вкладке — обратный отсчёт; у «Задач» — число открытых задач);
  «Мои задачи» (добавить, ▶ сразу запустить таймер, изменить, «уже сделано», удалить, «Сделанные» с возвратом);
  «Зоны» (переименовать/удалить комнату, добавить зону, вкл/выкл в рулетке, название, подсказка, части, удалить зону, новая комната);
  «Настройки» (звук, вибрация, «не гасить экран», «проверить сигнал», таймер по умолчанию, данные, версия);
  запрос `navigator.storage.persist()` при запуске.
- Файлы: src/App.tsx, src/hooks/useRoute.ts, src/ui/{BottomNav,Switch,TasksScreen,ZonesScreen,SettingsScreen}.tsx,
  src/main.tsx, src/index.css, src/App.test.tsx.
- Команды: `npm test` → 8 файлов, 68 тестов ок; `tsc -b`, `npm run lint`, `npm run build` → ок.
  Playwright (Pixel 7): задачи добавляются и видны на колесе, «Назад» возвращает на рулетку, задача стартует из списка,
  выключение зоны и новая часть сохраняются, вибрация выключается, ошибок в консоли нет; прежний сценарий таймера — ок.
- Коммит: «feat(m1): tasks, zones editor, settings and bottom navigation» (хеш — в `git log`).
- Следующий шаг: M1, шаг 4 — README, документы, слить в main, деплой, чек-лист.
