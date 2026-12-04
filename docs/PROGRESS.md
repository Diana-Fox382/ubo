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

## 2026-12-04 10:50 UTC — ветка `claude/zen-cori-28k0nc` — M1, шаг 4 (движок таймера, документы, main)

- Исправлено: сигнал/вибрация/Wake Lock жили на экране рулетки и терялись при уходе на другую вкладку —
  вынесены в `src/ui/TimerEngine.tsx` (смонтирован всегда); по окончании приложение возвращается на «Время вышло!».
  Звук разблокируется первым касанием (важно после перезагрузки посреди таймера).
- Документы: README (как пользоваться, ограничение браузера), DECISIONS (уточнения M1), HANDOFF.
- Команды: `npm test` → 68 ок; `tsc -b`, `npm run lint`, `npm run build` → ок. Playwright: таймер 5 мин, уход во «Задачи»,
  конец → вернулись на «Время вышло!», вибрация [300,150,300,150,600], сигнал конца запланирован заранее
  (8 осцилляторов), на паузе 10 мин — сигнала нет; ошибок в консоли нет.
- Чек-лист M1 для телефона: в сообщении владелице.
- Коммит: «fix(m1): run the timer signal on every tab; docs for M1» (хеш — в `git log`); ветка слита в main.
- Следующий шаг: ждём включения Pages и проверки на телефоне; затем M2.

## 2026-12-04 12:35 UTC — ветка `claude/zen-cori-28k0nc` — деплой M0+M1

- Начало сессии: дерево чистое, main = ветка = d425789, `npm test` → 68 ок. Владелица включила Pages (`has_pages: true`).
- Перезапуск: `gh api -X POST …/actions/runs/47319726122/rerun-failed-jobs` → попытка 2: build (ci, test, build,
  configure-pages, upload) — success; deploy — success. Деплой github-pages: sha d425789, state success,
  environment_url https://diana-fox382.github.io/ubo/.
- Живую страницу из среды открыть нельзя: curl → прокси 403 (CONNECT tunnel failed), web-fetch → DNS ENOTFOUND.
  Проверка на телефоне — за владелицей.
- Чек-лист M1 (отправлен владелице): колесо с её зонами и версия d425789; «Крутить» → карточка, у полки — коробка,
  «Перекрутить» → другая зона; 5 мин + уход во «Задачи» → сигнал, вибрация, «Время вышло!»; «Ещё 5 минут» + «Готово» →
  конфетти и «Засчитано: 10 минут»; задача на колесе с ✏️ и ▶; выключенная зона пропадает с колеса;
  таймер + блокировка экрана — прозвучал ли сигнал; по желанию — установить на «Домой».
- Файлы: docs/HANDOFF.md, docs/PROGRESS.md. Коммит: «docs: M0 deployed, M1 awaiting phone check».
- Следующий шаг: ответ владелицы по чек-листу M1 → правки → M2.

## 2026-12-04 12:45 UTC — ветка `claude/zen-cori-28k0nc` — оформление по образцу

- Запрос владелицы: оформление как на присланном образце (тёмно-зелёное «стекло», шалфейные кнопки-пилюли, засечки).
- Сделано: новая тема в `src/index.css` (палитра снята с образца, стекло, кнопки-пилюли, плавающая нижняя панель),
  шрифты Cormorant Garamond 600 + Manrope (woff2 в `src/assets/fonts/`, OFL), иконки lucide-react вместо эмодзи,
  «ботаническое» колесо с подбором цвета подписи по контрасту (`src/lib/color.ts` + тест), шапка с листиком,
  кнопка «Крутить» со стрелкой, градиент в кольце таймера, слой фона `.backdrop` (готов к фото).
- Файлы: src/index.css, src/App.tsx, src/ui/{Wheel,ResultCard,Roulette,ActiveSession,ProgressRing,BottomNav,TasksScreen,
  ZonesScreen,SettingsScreen}.tsx, src/lib/color.ts (+ test), src/assets/fonts/*, package.json, docs/*, README.md.
- Команды: `npm test` → 9 файлов, 70 тестов ок (тест контраста сначала упал на #5f7d63 — цвет заменён);
  `tsc -b`, `npm run lint`, `npm run build` → ок (precache 19 файлов, 437 КБ). Playwright: все три сценария
  (таймер, экраны, движок сигнала) проходят, ошибок в консоли нет; скриншоты просмотрены.
- Коммит: «feat(design): botanical glass theme inspired by the owner's reference» (хеш — в `git log`).
- Следующий шаг: фото от владелицы → фон; ответ по чек-листу M1 → M2.

## 2026-12-04 13:06 UTC — ветка `claude/zen-cori-28k0nc` — фото фона

- Начало: main = ветка = 348c214, дерево чистое, `npm test` → 70 ок. Деплой 348c214 (run 47337285504) — success.
- Владелица прислала 2 фото (листья, клевер; 2000×1121, sRGB, метаданных об источнике нет) и попросила звук рулетки.
- Сделано: `src/assets/img/bg-{leaves,clover}.webp` (PIL, WebP q72: 156 и 104 КБ); `src/config/backgrounds.ts`
  (список, проверка id, классы); `settings.background` (по умолчанию «Листья», проверка при загрузке);
  CSS: `.bg-leaves`/`.bg-clover` (фото, точка обрезки, вуаль), `.has-photo`, `--bg-gradient`, высота фона 100lvh;
  карточка «Фон» с миниатюрами в «Настройках»; webp — в precache. Исправлено: фон `body` закрывал `.backdrop`;
  навигация «вкладка → вкладка → Рулетка» после открытия сразу на вкладке уводила на пустую страницу (useRoute.ts).
- Тесты: + backgrounds.test.ts (CSS-правило каждого фото указывает на файл; читает index.css через `?raw` —
  для этого в vite.config.ts `test.css.include`), + storage (фон), + useRoute.test.ts (на старом коде падает).
  `npm test` → 11 файлов, 75 тестов ок; `npm run lint` → ок; `npm run build` → ок, precache 21 файл (692 КБ),
  в CSS адреса `/ubo/assets/bg-*-<hash>.webp`.
- Playwright (412×915, DPR 1): главный, карточка результата, «Настройки», «Задачи», таймер, финал — на трёх фонах,
  ошибок нет. Контраст (замер по скриншотам): серый текст на карточке / «УБОРКА-РУЛЕТКА» — листья 6.8 / 6.9,
  клевер 4.96 / 5.27 (после усиления вуали; было 4.2), без фото 6.0 / 6.6. 1280×800 — фото целиком, выглядит хорошо.
- Файлы: src/assets/img/*, src/config/backgrounds(.test).ts, src/domain/{types,seed}.ts, src/storage/storage(.test).ts,
  src/App.tsx, src/ui/SettingsScreen.tsx, src/index.css, src/hooks/useRoute(.test).ts, vite.config.ts,
  docs/{SPEC,DECISIONS,HANDOFF,PROGRESS}.md, README.md.
- Коммиты: «feat(design): owner's background photos with a picker in Settings», «fix(nav): …» (хеши — в `git log`).
- Следующий шаг: звук рулетки (см. HANDOFF).

## 2026-12-04 13:14 UTC — ветка `claude/zen-cori-28k0nc` — звук рулетки

- Деплой фото фона: cf6c88d, run 47340694102 — success.
- Сделано: `src/lib/easing.ts` (cubic-bezier: прогресс по времени и обратная функция); `spinTickTimes` и `SPIN_EASING`
  в `src/domain/roulette.ts`; константы `SPIN_MS`, `SPIN_MS_REDUCED`, `SPIN_CURVE`, `SPIN_TICK_MIN_GAP_MS` в config;
  `playSpinTicks` / `stopSpinTicks` в `src/lib/sound.ts` (сгенерированный «деревянный» щелчок, очередь на часах
  AudioContext, ожидание «пробуждения» звука); Roulette.tsx — одна длительность на анимацию, запасной таймер и щелчки,
  обрыв щелчков при уходе с экрана; Wheel.tsx — переход задаётся из кода; из CSS убраны кривая и 0.6s для reduced motion;
  подсказка «Звук» в настройках.
- Первый вариант (пропуск слишком близких щелчков) дал скачок ритма 81 → 45 мс на замедлении → заменён на
  «ровная трещотка, потом каждая граница»; тесты: ритм только замедляется (ровные сектора), ≥ 45 мс между щелчками
  (неровные сектора), каждый щелчок после трещотки — ровно на границе.
- Команды: `npm test` → 12 файлов, 83 теста ок; `npm run lint` → ок; `npm run build` → ок (precache 21, 694 КБ).
- Playwright (412×915): щелчки перехватом `AudioBufferSourceNode.start` против поворота колеса по кадрам (getComputedStyle):
  37–38 щелчков, интервалы 45 … 45, 46, 49, 54 … 282, 466 мс; ошибка синхронизации 0…+4 мс (было −17…−20 мс при запасе
  30 мс → запас 10 мс). Звук выкл. → 0 щелчков и 0 нот; уход во «Задачи» на 0,3 с → все щелчки остановлены;
  reduced motion → переход 600ms, 10 щелчков; аудио «running» уже на первом касании. Ошибок на странице нет.
- Файлы: src/lib/{easing,easing.test,sound}.ts, src/domain/roulette(.test).ts, src/config/app.ts,
  src/ui/{Roulette,Wheel,SettingsScreen}.tsx, src/index.css, README.md, docs/{DECISIONS,HANDOFF,PROGRESS}.md.
- Коммит: «feat(roulette): wheel clicks in sync with the spin» (хеш — в `git log`).
- Следующий шаг: мелочи оформления (иконка, theme-color, конфетти) — см. HANDOFF.

## 2026-12-04 13:16 UTC — ветка `claude/zen-cori-28k0nc` — иконка и цвета в зелёной гамме

- Деплой звука рулетки: 618ca6d, run 47341938574 — success.
- Сделано: public/favicon.svg перекрашена (ботанические цвета колеса, фон #0f1d17); scripts/gen-icons.cjs берёт цвет фона
  из иконки; PNG-иконки перерисованы (`node scripts/gen-icons.cjs .`, просмотрены); theme-color в index.html и
  theme_color/background_color манифеста → #0f1d17; цвета конфетти из палитры.
- Команды: `npm test` → 83 ок; `npm run lint` → ок; `npm run build` → ок (precache 21, 724 КБ), в manifest #0f1d17.
- Владелица во время шага прислала: «Кнопкам не хватает объёма, как на фото, а ещё вот этого эффекта стекла» → SPEC.md, следующий шаг.
- Коммит: «style: green icon, theme colour and confetti» (хеш — в `git log`).

## 2026-12-04 13:22 UTC — ветка `claude/zen-cori-28k0nc` — объём кнопок и стекло

- Деплой иконки/цветов: dcaeaac (проверяется вместе с этим шагом).
- Просьба владелицы (с образцом): «Кнопкам не хватает объёма, как на фото, а ещё вот этого эффекта стекла».
  Изучены увеличенные фрагменты образца: край стекла светлый по всему контуру, заливка светлее фона, кнопка-пилюля
  светлее сверху, с бликом и тенью.
- Сделано (только src/index.css): выпуклые кнопки (`--primary-gradient`, `--raised-shadow`, нажатие), «утопленный»
  кружок со стрелкой; стекло — `--glass-fill`, `--glass-rim` (кольцо 1 px через mask-composite), `--glass-shadow`,
  размытие 22 px; ghost — только край; поля ввода утоплены; переключатель и активный раздел панели выпуклые;
  у `.btn` и `.card` убраны старые рамка/тень.
- Контраст: новый замер (Playwright прячет текст и снимает фон под ним, Python берёт 90-й процентиль яркости):
  сначала 15 из 33 мест < 4.5 (в т. ч. старые: подписи панели, чипсы); после правок цветов (muted #bac8be,
  чипсы — основной цвет, eyebrow — #bcd1aa, панель темнее) все ≥ 4.5, минимум 4.67.
- Скриншоты (412×915, DPR 1 и крупно DPR 2): главный, карточка результата, настройки, задачи, таймер, финал, зоны
  с редактором — на листьях, клевере, без фото; ошибок на странице нет.
- Команды: `npm test` → 83 ок; `npm run lint` → ок; `npm run build` → ок (precache 21, 726 КБ).
- Коммит: «style: raised pill buttons and frosted glass with a bright rim» (хеш — в `git log`).
- Следующий шаг: ответ владелицы (оформление, звук, ссылки на фото, чек-лист M1).
- 13:25 UTC: деплои dcaeaac (run 47342195382) и 4b1fa18 (run 47343248264) — success; на Pages 4b1fa18.
  Владелице отправлены: что сделано, чек-лист для телефона, вопрос про ссылки на фото.

## 2026-12-04 13:42 UTC — ветка `claude/zen-cori-28k0nc` — колесо из стекла

- Просьба владелицы: «Рулетка теперь сильно выделяется, сделай её более красивой…» (SPEC.md, 2026-12-04). Этот шаг —
  внешний вид колеса; выезд надписи — следующий шаг.
- Сделано: `src/config/wheel.ts` (диск, 6 оттенков стекла, цвет надписей, самый светлый фон, `tintIndex`);
  `src/lib/color.ts` — `blend`, `rgba` (убран `inkFor`: надписи теперь всегда светлые); `wheelLabel` перенесён
  в `src/domain/roulette.ts`; `src/ui/Wheel.tsx` переписан (диск, сектора, разделители, ободок со штырьками,
  `data-key` у надписей, блик, шайба с листиком, листок-указатель); стили колеса в `src/index.css`.
- Тесты: контраст каждого оттенка над самым светлым фоном ≥ 4.5 (мин. 4.87), чередование светлых/тёмных,
  `tintIndex` без одинаковых соседей (2…30 секторов), `rgba`, `wheelLabel`.
- Playwright (412×915): скриншоты на трёх фонах (главный и результат) и крупно (DPR 2) — без ошибок на странице;
  контраст каждой надписи в браузере (скрываются все надписи, по одной показываются, разница кадров = буквы,
  фон под ними, 90-й процентиль): мин. 4.69 («Без фото», «Туалет»), листья 4.84, клевер 6.1;
  плавность вращения при замедлении процессора ×4: медиана кадра 16,7 мс, p95 16,8 мс, долгие кадры только
  в начале и в конце.
- Команды: `npm test` → 13 файлов, 88 тестов ок; `npm run lint` → ок; `npm run build` → ок.
- Файлы: src/config/wheel(.test).ts, src/lib/color(.test).ts, src/domain/roulette(.test).ts, src/ui/Wheel.tsx,
  src/index.css, docs/{DECISIONS,HANDOFF,PROGRESS}.md.
- Коммит: «style(wheel): frosted glass wheel with a leaf pointer» (хеш — в `git log`).
- Следующий шаг: выезд надписи после остановки (крупно → становится заголовком карточки).
