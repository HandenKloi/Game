# Aethernfall — архитектура

Состояние на версию 4.2.2 (декабрь 2026). Документ описывает:
- как устроена игра;
- какие у неё слабые места;
- что пересматривать по мере роста.

API для модов описан отдельно, в [`mods/API.md`](mods/API.md).

## 1. Требования

**Функциональные**
- Изометрическая 2.5D экшен-RPG: 3 зоны, квесты, боссы, круги сложности.
- Жизнь вокруг основного цикла: торговля, ремесло, контракты, жители и звери, рыбалка, кости, испытания, трофеи.
- Новые системы добавляются модами, без правок ядра.

**Нефункциональные**

| Что | Цель | Сейчас |
|---|---|---|
| Частота кадров на iPhone 16 | 60 fps | держит; авто-качество снижает уровень, если не тянет |
| Время всех модов в кадре | ≤ 1.5 мс | life ≈ 0.9–1.05 мс в худшем случае, остальные меньше |
| Холодный старт | ≤ 2 с на 4G | бандл 383 КБ min (≈ 112 КБ gzip) + 4 текстуры |
| Офлайн | после первого запуска | Service Worker, network-first для оболочки |
| Сервер | не нужен | статический хостинг, сейвы на устройстве |

**Ограничения:**
- один разработчик;
- vanilla JS без фреймворков и зависимостей в рантайме;
- хостинг — GitHub Pages.

## 2. Общая схема

```
                       index.html  (HUD-разметка, канвас, диалог, меню)
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
        game.js — ядро              style.css
  ┌───────────────────────────────┐
  │ loop (rAF, лимит FPS)         │
  │   update(dt) ×N подшагов 1/60 │──► hook('update')
  │   render()                    │──► hook ground/draw/lights/emissive/overlay
  │   uiTick() 20 Гц, minimap 10 Гц│──► hook('minimap')
  │ бой · враги · квесты ядра     │──► hook kill/collect/advance/die/zone
  │ сейв/загрузка                 │──► mods[id].save()/load()
  └──────────────┬────────────────┘
                 │  globalThis.AE  (шина: хуки, фильтры, реестры, UI)
     ┌───────────┼────────────┬────────────┐
     ▼           ▼            ▼            ▼
 economy.js   quests.js    life.js      fun.js
 торговля,    доска,       жители,      рыбалка, кости,
 ремесло,     истории,     звери, день/ испытания, клады,
 баффы        журнал       ночь, сундуки трофеи

 Хранилище:  localStorage['aethernfall_save_v40']  ← один JSON, в т.ч. mods:{id:data}
 Кэш:        sw.js → CacheStorage 'aethernfall-<build>'

 Поставка:   исходники ──./build.sh──► docs/ (1 бандл, minify, safari15, штамп версии)
                                         └──► GitHub Pages (ветка claude/great-bohr-fuanlm, /docs)
```

## 3. Детали

### 3.1 Кадр
`loop()` (`game.js` ≈ стр. 790):
1. Прошедшее время ограничивается 100 мс.
2. Hitstop и slow-mo масштабируют `dt`.
3. Мир обновляется фиксированными подшагами не длиннее 1/60 с; `update()` в конце вызывает `hook('update', dt)`.
4. Дальше идут камера, атмосфера и `render()`.

Отрисовка идёт проходами:
- земля — чанки 512², кэш LRU, плюс хук `ground`;
- объекты, отсортированные по глубине, в том числе объекты модов через `draw(push, vis)`;
- карта света в ¼ разрешения с режимом multiply (хук `lights`);
- аддитивное свечение (`emissive`);
- экранный оверлей (`overlay`).

HUD обновляется в `uiTick()` с частотой 20 Гц, миникарта — 10 Гц.

Поэтому `AE.useTarget` и прочее UI-состояние отстают от симуляции до 50 мс, и тестам нужно ждать реальные кадры.

### 3.2 Мод-API
Мод — объект `{id, init, update, draw, save, load, …}`, который передаётся в `AE.register()`. Есть два вида расширений:
- **хуки** — события и проходы отрисовки;
- **фильтры** — `maxHp dmg armor speed crit gold xp ambient`: значение проходит цепочкой через все моды.

Кроме того, моды получают:
- реестр предметов `registerItem`;
- вкладки меню `addTab` и панели;
- диалоги с вариантами;
- захват ввода для мини-игр (`capture`);
- кандидатов для кнопки «Действие» (`interact`) с приоритетом.

Правила пересечения:
- кнопку «Действие» получает ближайший объект минус бонус приоритета;
- места в лагере зарезервированы (см. API.md).

**Порядок загрузки:**
- в dev моды подключаются отдельными `<script defer>` после ядра;
- в prod `build.sh` склеивает их в конец того же файла;
- в обоих случаях ядро уже вызвало `boot()`, который начинается с синхронного `load()`, а `AE.register()` выполняется до конца асинхронной загрузки текстур.

`register()` устойчив к позднему вызову:
- передаёт мод-данные из уже прочитанного сейва (`modRaw[id]`);
- если игра уже запущена, сразу вызывает `zone` и `ready`.

### 3.3 Сохранения
```
aethernfall_save_v40 = {
  v: 4, zoneId, cycle, qs: {zone: {s, c}},
  p: {level, xp, gold, pot, sword, armor, hp, inv: {…все ключи, включая предметы модов}},
  mods: { economy: {…}, quests: {…}, life: {…}, fun: {…} }
}
```
- Настройки лежат отдельно, в `aef_settings_v4`.
- Сейв пишется целиком: через 0.8 с игрового времени после последнего `saveSoon()`, а сразу — при переходе между зонами, сворачивании приложения (`visibilitychange`) и закрытии (`pagehide`).
- **Два слота.** Перед записью основного слота его прошлое валидное содержимое копируется в `aethernfall_save_v40_prev`, но не чаще раза в минуту. Если основной слот не читается (битый JSON, нет `p`), `load()` берёт резервный и сообщает об этом тостом.
- Если запись не удалась (квота, приватный режим), игрок один раз за сессию видит тост «Не удалось сохранить».
- **Код сейва** («Настройки» → «Сохранение»): `AEF1.` + base64 от UTF-8 JSON сейва. На телефоне он уходит в системное меню «Поделиться», на ПК — в буфер обмена; если ни то ни другое недоступно, показывается поле с кодом. Импорт проверяет код, кладёт текущий прогресс в резервный слот и перезагружает игру.
- `noSave` блокирует автосохранение на `pagehide` при «Начать заново» и импорте, иначе уходящая страница перезаписала бы результат.
- При старте вызывается `navigator.storage.persist()`: просьба к браузеру не вытеснять данные.
- Данные модов, которые сейчас не загружены, сохраняются как есть (`modRaw`), поэтому отключённый мод не теряет прогресс.
- При первом запуске сейв 3.x (`aethernfall_save_v34`) переносится автоматически.

### 3.4 Кэш и обновления
`sw.js`:
- при установке прекеширует оболочку и текстуры;
- HTML, JS, CSS и манифест отдаёт по сети (`no-store`), а при отсутствии сети — из кэша;
- картинки берёт из кэша, если там есть, иначе с сети.

`build.sh` штампует в query-строки и имя кэша новую метку сборки. Активация SW удаляет старые кэши. Новая версия подхватывается при следующем открытии.

- **Прекеш честный:** если `addAll` не удался, установка нового SW падает, и старый воркер со своим кэшем остаётся главным (браузер повторит позже). Раньше ошибка глоталась, и активировался воркер с пустым кэшем.
- **Баннер «Доступна новая версия · Обновить»:** игра сравнивает метку своего `game.js` с меткой в живом `index.html`. Проверка идёт через минуту после старта, раз в 15 минут, при возврате в приложение и на `controllerchange` у SW. Кнопка сохраняет игру и перезагружает страницу.

### 3.5 Изоляция ошибок
- Каждый вызов хука, фильтра и метода мода обёрнут в `try/catch` с логом `[mod id] hook`. Упавший мод теряет свою функцию, но игра продолжает работать.
- Обращения к `localStorage` тоже обёрнуты, поэтому приватный режим и переполнение квоты не роняют игру.
- **Журнал ошибок модов** (`AE.modErrors`): каждый сбой считается. В «Настройках» → «Моды» виден статус каждого мода и последняя ошибка, а на вкладке «Настройки» появляется красная точка.
- **Автоотключение:** 3 сбоя подряд одного и того же хука отключают мод до перезапуска. Его хуки, фильтры, вкладки и объекты останавливаются, данные снимаются снимком и остаются в сейве. Игрок видит тост «Мод „…“ отключён из-за ошибок».
- **Версии мод-сейвов:** `modv[id]` хранится рядом с `mods[id]`. Если сохранённая версия ниже `mod.version`, перед `load()` вызывается `mod.migrate(data, from)`.
- **Бюджет кадра:** время каждого мода за кадр считается и выводится в FPS-оверлее. Если мод > 1 мс/кадр три секунды подряд, пока FPS ниже 90% цели, его `update` переходит на каждый второй шаг (с суммарным `dt`). Возвращается, когда FPS держится 10 секунд.

## 4. Надёжность и масштаб: риски

| # | Риск | Последствие | Важность |
|---|---|---|---|
| R1 | Safari чистит хранилище сайта, если его не открывали 7 дней (ITP). На приложение, добавленное на экран «Домой», это не распространяется | у игрока из вкладки Safari пропадает весь прогресс | смягчено в 4.1.1: подсказка «На экран Домой», предупреждение в настройках, код сейва |
| R2 | Один ключ, без бэкапа; ошибка записи (`QuotaExceeded`) проглатывается | битый или неполный сейв = потеря прогресса без предупреждения | закрыто в 4.1.1: резервный слот, тост об ошибке записи |
| R3 | У мод-данных нет версии | меняется формат данных мода → старые сейвы ломают его `load()` | закрыто в 4.2: `version` + `migrate` |
| R4 | Ошибки модов видны только в консоли | на телефоне сломанная фича молчит | закрыто в 4.2: журнал в настройках, автоотключение, тост |
| R5 | Прекеш SW: `addAll(...).catch(()=>{})` | неудачная установка = нет офлайна, и никто об этом не узнает | закрыто в 4.2: установка падает, старый кэш живёт |
| R6 | Dev (отдельные скрипты) и prod (склейка) грузят моды по-разному | ошибка только в одном режиме | закрыто: CI гоняет `tests/smoke.js` на обоих на каждый пуш |
| R7 | Сборка `docs/` коммитится в рабочую ветку | шумные диффы, сайт может отстать от исходников, если забыть `./build.sh` | смягчено в 4.2: CI падает, если `docs/` устарел; деплой через Actions готов, но выключен |
| R8 | Каждый мод добавляет работу в каждый кадр | при 6–8 модах бюджет кадра на слабых iPhone закончится | смягчено в 4.2: замер по модам, прореживание `update` |

Что уже сделано:
- `build.sh` берёт dev-метку из `index.html`, а не из захардкоженной строки;
- он падает, если `sw.js`, `style.css` или `manifest.json` с ней не совпадают, и если в бандле остались ссылки на `mods/`;
- автотесты лежат в `tests/`, а `selftest.html` сверяет версии с файлами.

## 5. Компромиссы

| Решение | Почему так | Цена | Когда пересмотреть |
|---|---|---|---|
| Один бандл через `cat` + esbuild вместо ES-модулей | ноль инфраструктуры, один запрос, Safari 15 | глобальное пространство, порядок задаёт список в `build.sh` | когда модов > 6 или появятся общие утилиты между модами |
| Моды через `globalThis.AE` | моды можно подключать и выключать без сборки, легко тестировать в консоли | нет типов, контракт держится на `API.md` | при переходе на TS или модули |
| localStorage вместо IndexedDB | синхронно, просто, сейв < 50 КБ | лимит ~5 МБ, синхронная запись на главном потоке, ITP | сейв > 500 КБ или нужен журнал и бэкапы |
| Сейвы только на устройстве | нет сервера, нет аккаунтов, нет затрат | нельзя перенести прогресс, нет таблицы рекордов | когда игроков больше, чем друзей |
| `docs/` в git вместо деплоя через Actions | работает без настроек CI, сайт = коммит | шум в истории, риск забыть сборку | при первом же «забыл собрать» |
| Канвас 2D, всё рисуется кодом | нет пайплайна ассетов, 4 текстуры на весь мир | CPU-рендер, потолок по количеству объектов | если понадобится в разы больше объектов в кадре |

## 6. Дорожная карта

**P0 — защитить прогресс игроков — сделано в 4.1.1**
1. ✅ **Экспорт и импорт сейва** в «Настройках»: код `AEF1.…`. Это закрывает R1 и R2 и даёт ручной перенос между устройствами.
2. ✅ **Подсказка «Добавь на экран Домой»**: только Safari на iOS, не в режиме `standalone` и не во фрейме; после 8 минут игры (не в бою и не в мини-игре), не чаще раза в 3 дня. Плюс постоянное предупреждение в «Настройках». Это закрывает R1.
3. ✅ **Два слота с ротацией** (`_v40` и `_v40_prev`) и проверка JSON при загрузке. Если основной слот битый, игра берёт предыдущий. Это закрывает R2.

**P1 — надёжность — сделано в 4.2.0**
4. ✅ Версии мод-сейвов: `version` + `migrate(data, from)`, хранятся в `modv` (R3).
5. ✅ Журнал ошибок модов: `AE.modErrors`, раздел «Моды» в «Настройках», красная точка на вкладке, тост и автоотключение после 3 сбоев подряд (R4).
6. ✅ Баннер «Доступна новая версия · Обновить»; честный прекеш в SW (R5).
7. ✅ GitHub Actions (`.github/workflows/ci.yml`) на каждый пуш:
   - проверка, что `docs/` собран из текущих исходников (`tests/docs-fresh.sh`);
   - `tests/smoke.js` на dev и на prod-сборке;
   - Pages-артефакт.

   Деплой из Actions написан, но **выключен**. Чтобы включить:
   - Settings → Pages → Source: «GitHub Actions»;
   - в Settings → Environments → `github-pages` разрешить ветку `claude/great-bohr-fuanlm` (по умолчанию туда пускает только `main`);
   - Settings → Variables → `PAGES_VIA_ACTIONS` = `true`.

   После этого `docs/` можно удалить из git (R7).

   Попытка 15.12.2026: переменная выставлена, деплой упал с «Branch "claude/great-bohr-fuanlm" is not allowed to deploy to github-pages due to environment protection rules». Правило окружения в мобильной версии GitHub не редактируется, поэтому всё откатили: Pages снова берёт `docs/` из ветки, `PAGES_VIA_ACTIONS` выключена. Включать — с компьютера, начиная с правила окружения.
8. ✅ Бюджет кадра на мод: замер в FPS-оверлее, прореживание `update` у прожорливого мода, пока FPS проседает (R8).

**P2 — рост — разобрано в 4.2.2: сделано то, что окупается сейчас; остальное ждёт порогов**

Замеры (`tests/perf.js`, первый визит, Chromium; ×4 — эмуляция медленного CPU):

| Что | ×1 | ×4 | Бюджет |
|---|---|---|---|
| Старт до игры (локально, без сети) | ~50 мс | ~175 мс | ≤ 2 с |
| Генерация куска земли, худший | 2.5 мс (средн. 1.0) | 10.8 мс (средн. 4.5) | ≤ 16 мс (один кадр) |
| Вход в зону, худший | 4.5 мс | 16 мс | ≤ 150 мс |
| Исполнение всех 4 модов при загрузке | ~7 мс | ~12 мс | — |

9. ⏸ **Облачные сейвы и таблица рекордов** — отложено по решению владельца: сервера пока не будет. Перенос прогресса закрывает код сейва (P0). Если вернёмся:
   - Cloudflare Workers + KV/D1 (бесплатного лимита с запасом хватит на сотни игроков);
   - анонимный ID устройства плюс короткий код переноса, без аккаунтов;
   - рекорды проверять на сервере на правдоподобие, клиенту не доверять.
10. ⏸ **Ленивая загрузка модов** — не нужна: все моды исполняются за ~10 мс, а старт на порядок ниже бюджета. **Порог, чтобы вернуться:** старт на телефоне > 1.5 с, или бандл > 250 КБ gzip (сейчас ~117 КБ).
11. ⏸ **Генерация земли в Worker / OffscreenCanvas** — не нужна: кусок рисуется за 1–2.5 мс (11 мс даже на ×4), это меньше одного кадра, а при входе в зону экран всё равно затемнён. Перенос всего рисования земли в воркер — большая переделка ради 1–2 мс. **Порог:** худший кусок > 12 мс на телефоне (виден в FPS-оверлее как `земля средн/макс`).
12. ✅ **TypeScript-декларации для `AE`** — `mods/ae.d.ts` (см. `mods/API.md`). CI проверяет, что они компилируются; все 4 мода сверены с ними без расхождений в API. ⏸ **ES-модули** — по-прежнему при > 6 модах.

Чтобы пороги было видно, в 4.2.2 добавлены встроенные счётчики: время старта, генерации кусков земли и сборки зоны. Они есть в `__AE.pf` и в FPS-оверлее (вторая строка), а `tests/perf.js` в CI падает, если бюджет превышен.

## 7. Как проверять

```bash
./build.sh                                   # сборка; падает при рассинхроне версий
python3 -m http.server 8780 &                # dev
(cd docs && python3 -m http.server 8781 &)   # prod-бандл
node tests/smoke.js http://localhost:8780/
node tests/smoke.js http://localhost:8781/
```
Плюс `selftest.html` на dev-сервере для статических проверок. Подробнее — в [`tests/README.md`](tests/README.md).

## Graphics layer (4.3.0)
All of it is cheap by construction: the heavy work happens once (sprite cache, ground chunks) or at quarter resolution (the light map).
- **Sprites** (`sprite(..., fin)` + `finishSprite`): outline, top-left light and base ambient occlusion are baked at cache time; baked shadows are kept apart so they are not outlined (`fin=1` for `shadowE`, `fin=2` separates by alpha for mods). Off on the `low` tier (`QUAL.fin`).
- **Ground** (`paintGround`): second macro colour layer, road-edge pebbles and tufts, water foam, lava rim.
- **Light map** (`renderLights` → `lightFinish`): a soft per-zone vignette multiplied in (edge 0.6, from half the radius), free at full resolution. Characters' shadows lean away from the campfire (`shadowC`).
- **Removed in 4.3.1: bloom and Mistwood light shafts.** An iPhone recording of 4.3.0 showed the full-frame bloom washing the whole picture grey ("мыло"), its 1/7-resolution copy upscaling into visible blocks around lanterns and the campfire, and the shafts reading as stray bands across the screen. Glow stays per light (`glow`/`glowSpr`, additive radial sprites), which is clean at any resolution.
- **Characters** (`humanoid`): gradient tunic, outlines, head highlight, idle cloak sway. **Effects**: dust when running/dodging, hit rings and metal sparks, gradient sword trail.
- **Loading screen** (`assets/splash.webp`) and the app icons come from an AI image generator (Higgsfield `z_image`); world art stays procedural to keep one style.
Measured (headless, software raster, so pessimistic): worst ground chunk 2.8 ms ×1, boot 53 ms; frame cost +~4 ms mid, +~9 ms high in software rendering. Real GPU numbers need a phone recording.

## Audio layer (4.3.1)
- **Graph** (`audioInit`): sound effects, ambience and music each have a gain bus → `DynamicsCompressor` → master. Effects also feed a short generated-impulse reverb (`ConvolverNode`), so hits have a body instead of a dry click. The context starts on the first tap (iOS rule).
- **Effects** (`SFX`, `samp`): CC0 samples (`assets/audio/sfx`, ~300 KB of MP3) are fetched and decoded after the first tap; each name picks a random variant with ±6% pitch and ±10% level. Until they load, and for names without a sample, the old oscillator synth plays. Footsteps follow the walk cycle (`stepTick`), softer and lower off the road.
- **Music** (`musicTick`): one track per zone plus a boss track while the boss bar is up (held 4 s). It streams from a pair of `<audio>` elements through `MediaElementSource` with a 2 s crossfade, instead of decoded buffers: a 160 s stereo track would decode to ~56 MB. 1.5 s before a track ends it crossfades into a fresh copy of itself on the other element: on an iPhone recording `<audio loop>` restarted with a ~0.6 s hole (4.3.2). The first `play()` happens inside the first tap, and a refused start is retried on the next tap. The service worker leaves music alone (`<audio>` asks for byte ranges and Safari plays only a 206 answer); effects are cached first like images.
- **Ambience** (`amb(name, level)`, `G.amb` for mods): looping campfire crackle by distance to the camp fire; rain from the life mod's weather. Menus and dialogs duck music and ambience; a hidden tab pauses everything.
- **Settings**: «Музыка» and «Звуки», each Выкл / Тихо / Громко; the old single «Звук» switch migrates (off → both off).
- Sources and authors: `assets/audio/CREDITS.md` (all CC0, OpenGameArt). Smoke test checks decoding, zone music, the crossfade, the off switch and the migration.

## Content: the Frost Pass (4.4.0)
- **Zone order** is now mistwood → stonevale → ashfield → **frostpass** → mistwood. The new cycle starts when the player leaves the zone whose `next` is `mistwood`, so adding a zone means changing two `next` fields, not the travel code. A 4.3 save loads as is: the loader merges `qs` key by key and the new key starts at step 0.
- **`frostpass`** (`i:3`): snow palette (`pal.snow`), frozen ponds (`ice:1` in `ponds`: no foam, cracks and a sheen), props `snowpine` and `crystal`, a snowfall atmosphere (`atmo:'snow'`), its own vignette colour and music track.
- **Enemies**: `icewolf` (the wolf drawing with `fur`/`dark`/`eye` from the table), `troll` (a heavy humanoid with a slam), `wraith` (a floating hooded spirit, drawn by `drawWraith`). A table entry with `shot:'frost'` fires frost bolts: a hit calls `chill()`, which slows the player to 60% for 2.2 s.
- **Boss `frostlord`**: a big wraith with an ice crown. Its new attack `spikes` marks spots under the player, ahead of them and beside them (one more when enraged), then raises ice spikes there (`SPK_R` 54). Too far away, it uses `fan` instead. On enrage it calls two ice wolves.
- **Skill `s3` «Небесный удар»** (level 7, 9 s, 35 stamina): `leap()` jumps to the nearest enemy within 300 px, or 170 px forward, in 0.42 s with invulnerability; `leapLand()` hits everything within 135 px for 2.2× damage and stuns non-bosses for 1.2 s. Keys 4 / T, a fourth round button over the attack button.
- **Mods** know the zone too: villagers, lore stones, shrines, a warm spring, snow and blizzard weather, white hares and birds (life); board contracts and names (quests); goods prices (economy); a trial medal (fun). Smoke test covers the old save, the spawn table, the slow, the leap lock and hit, and the boss's spikes.
- **Fixes found on the snow** (bright ground shows what dark ground hid): a thin dark grid every 512 world px. At medium quality the chunk scale (1.15) gave a 588.8 px canvas, so its last pixel column was part-painted and dark. The chunk now scales to a whole number of pixels. Ground colour blobs now also loop far enough out (their radius) that a neighbour chunk can't cut one off. Dead trees got a taller sprite box: their tops were clipped flat. Crystal and wraith glows are softer: on snow they read as white blobs.

## Combat depth: the hero mod (4.5.0)
- **Core hooks.** `hitEnemy(e, base, kb, a, stagger, src)` is the one path for player damage: `dmgVs` filter → crit roll (`crit`, `critMul`) → damage → `hit` hook → kill at 0 hp. Every caller passes a source tag (`swing1..3`, `s1`, `s2`, `s3`, shots carry `src`). `hurtPlayer` runs `taken` after armor, fires `hurt`, and asks `lethal` before death. `perfect`, `dodge` and `skill` hooks; `cd`, `stRegen` and `regen` filters.
- **`mods/hero.js`** («Герой» tab):
  - **Talents:** 23 in three branches (Клинок, Стойкость, Чары). One point per level after the first; a tier opens after 3/6/9/12 points in its branch. Respec costs gold.
  - **Gear:** 4 slots (weapon, helm, chest, boots), 5 rarities from Обычный to Легендарный, 12 affixes, item level from player level, zone and cycle. The adjective agrees with the base noun.
  - **Legendaries:** Клинок Зари (sparks on the third swing), Венец грозы (lightning on crits), Сердце феникса (cheats death every 120 s), Сапоги бурана (speed and a slowing whirl after a dodge).
  - **Crafting:** upgrades +1..+5 for essence and gold; salvage gives essence; sell gives gold. The bag holds 24 items.
  - **Drops:** fall on the ground with a light beam in the rarity colour and are picked up by walking over them. Drop rates: normal enemies 4.5% (heavy ones more); champions, quest elites and bosses (two items) always drop, with better rarity weights.
  - **Champions:** 7% (+3% per cycle) of spawned enemies get one or two affixes: fast, stone, vampire (heals on hit), frost (chills), explosive (a delayed blast on death with a telegraph ring) and lord (calls two helpers at half health). They get a name tag and a coloured ring.
- **Proc safety:** follow-up damage (bleed, lightning, thorns) carries its own `src` and is skipped by the `hit` hook, so procs never chain.
- **Save:** talents, gear and bag live in `mods.hero`, validated on load (unknown affixes and slots dropped, talents trimmed if the level can't pay for them).

## Dungeons (4.6.0)
- **One dungeon under each zone** (Склеп под корнями, Крипта стражей, Огненные копи, Ледяная гробница). The gate is a stone arch placed from the zone seed 560–1500 px from camp, away from the portal and the boss arena; packs keep 340 px off it.
- **Snapshot, not regeneration.** Going down saves `Z, props, grid, nodes, enemies, pickups, respawns, camp, boss, roadSegs, mmBg` and swaps in a derived zone (`Z.dg`, dark ambient, `atmo:'cave'`, camp/NPC/portal far off-map). Coming up restores them as they were, so mods' objects and half-killed packs survive. Death below calls `exitDungeon()` before the usual camp respawn.
- **Layout** (`genDungeon(floor)`): a 43×28 grid of 64 px tiles; 5+floor rooms; a spanning tree of 2-tile L corridors plus one loop; start = leftmost room, end = farthest by corridor steps. Roles: arena, treasure, shrine (from floor 2), fight. A new seed every visit.
- **Walls** are rock tiles touching floor, drawn as depth-sorted sprites (`dgw`): tall (84 px) with a brick face, short (14 px) with floor right north of them, mid (46 px) with floor two tiles north, so a wall never hides the player standing in front of it. Sprites are cached per height, open-edge mask, variant and torch.
- **Collision** (`dgCollide`): circle against solid tiles, plus a last-good-position fallback for leaps and shoves. Shots die in walls; drops bounce off them.
- **Enemies** notice and attack only with line of sight (`e.los`, refreshed ~5×/s). Out of sight they follow a BFS distance field from the player's tile, rebuilt only when she changes tile. No leash below.
- **Rooms:** arena (doors become bars, two waves, then a chest), treasure (a chest and spike plates), shrine (a full heal once), urns that break on a swing or a dash. Spike plates cycle every 3 s: a red warning, then spikes hit everyone standing on them.
- **Floor 3** ends with a guardian (`lich`, `warden`, `exec`, `ilich`), wired as `boss` for the boss bar and music, with summons on enrage from `ET.summon`. Killing it adds a clear to `dgs[zone]` (saved), opens a big chest and an exit circle. Each clear adds 12% to enemy strength and rewards (max +60%).
- **Mods** below ground: see API.md "Dungeons and your mod". Hero (`dungeon:true`) drops gear from chests; economy keeps buff timers (`['update','overlay']`); fun gives two new trophies. Elite auras and name tags moved from the quests mod to the core so they work below too.
- **Cost:** headless, a dungeon frame renders in ~7 ms against ~11.6 ms on the surface (fewer, cheaper sprites); update ~0.04 ms.

## Story and codex: the story mod (4.7.0)
- **One mod, `mods/story.js`**, built only on the public API: `kill`, `npcChoices`, `interact`, `draw`, `emissive`, `lights`, `minimap`, `zone`, `ready`, `die`, plus `addTab('codex')` and four registered items. No core changes.
- **Saga.** A prologue at the start, then a chapter for each zone boss. The first kill of a zone boss on the surface (`e.boss && !G.dungeon && BOSS[zone] === e.type`) gives `aeth_<zone>` and queues a two-page «Видение» dialog. The dialog waits while the game is paused or the sheet is open, so it never stacks on another dialog. Chapter V opens with all four shards. Kills in later cycles only toast.
- **Conversations.** «Расспросить…» is added to each main NPC's dialog. Topics are data (`TALK`), some gated on the shard count, some with two replies. A dot marks topics not read yet; reads are saved per topic.
- **Echoes.** Two per zone, placed from `Z.seed` (≥520 px from camp, ≥600 px apart, `freeSpot`), with a collider. Drawn as a cached cairn sprite per zone plus a live floating crystal; glow and particles in the emissive pass; a minimap dot within 700 px until touched.
- **Codex tab** with four segments: saga (shards bar), people (met or not), bestiary (19 creatures, lore, a tactic checked against `ET` attacks, kill count; unknown ones collapsed to one line), echoes.
- **Save:** `{sh, ch, t, k, e, seenAt}`; all counters are coerced to integers on load.
- **Cost:** ~0.02 ms of update per frame in the perf overlay.

## Gear on the heroine (4.8.0)
- **Data, not sprites.** `LOOK.player` gains four optional fields that `humanoid` reads: `boots {c,t}`, `armor {c,t,pl,core}` (`armorPiece`: breastplate, pauldrons when `pl`, a pulsing gem when `core`), `helm {k,c,t}` (`helmPiece`: 1 cap, 2 helm with nasal, 3 crested, 4 crown over the hood; it replaces the hood for 1–3) and `blade {c,len,guard,wide,rune,glow}` for the sword. Any look can use them, enemies included.
- **The hero mod dresses her.** `calc()` ends with `dress()`. Material comes from rarity (`MAT`: leather, green-trimmed leather, steel, dark steel); the four legendaries have fixed looks; a blade at +3 or more glows in its rarity colour.
- **Combat feedback.** The swing arc takes the blade glow colour. A dash records an afterimage every 35 ms (`ghosts`, alive 0.24 s, only with outlines on) and draws them behind her at fading alpha.
- **Portrait.** `ctx` is a `let`: `portrait(canvas)` swaps it for the canvas's context, draws `humanoid` at a fixed scale, and swaps back in `finally`. The hero tab draws it on the next animation frame after rendering.

## The fifth zone: Сердце Падения (4.9.0)
- **`ZONES.heart`** (`i:4`) sits between the Frost Pass and the next cycle: `frostpass.next='heart'`, `heart.next='mistwood'`, so `travel()` still bumps the cycle on the way to the forest. Old saves load as before; `qs.heart` starts at step 0.
- **Palette-driven variants instead of new code paths.** Star pools are `lava` ponds (same damage, fishing, salamander rules) coloured by `pal.lava/lavaHi`, lit with `pal.lavaGlow`; ground cracks use `pal.crack`; crystals, monolith runes and obsidian edges read `pal.cry`, `pal.rune`, `pal.obsEdge`. Ground decals have an `i===4` branch (violet sparks, black snow). Atmosphere `star` adds particle kind 9 (rising violet motes).
- **Enemies.** `voidwolf` (wolf drawing with `fur/dark/eye`), `starknight` (a humanoid wearing the 4.8 gear fields), `starcaster` (staff, `soul` shots and a fan), `shardgolem` (golem drawing with `gb/gl/gr` colours), boss `kair` and dungeon guard `voidlich`. `d.spk:'star'` turns spikes violet (telegraph, blades, glow).
- **Music:** no track of its own yet; `heart` plays `ashfield.mp3` through a name map at the `<audio>` source.
- **Mods:** life (three villagers, two lore stones, shrines, a spring, crows only), quests (contracts, elites, a delivery line, Вейл's board text), economy (prices), fun (trials and the five-dungeon trophy), story (Вейл's topics, two echoes, the father's vision, chapter VI and an epilogue; shards stay four).
- **Test link** `?zone=heart` starts at level 12 with sword and armour 3.

## Polish (5.0.0)
- `heart.mp3` is the crater's own track; the `{heart:'ashfield'}` fallback in the music player is gone. The smoke audio block checks that the crater streams it.
- Dungeon torch flames come from `TFL[def.torch]` (`warm`, `cool`, `violet`; unknown names fall back to `warm`), so «Недра Сердца» burns violet.
- Balance: non-boss enemies are scaled by the zone (`hm=(1+zi*.75)`, `dm=(1+zi*.55)`), so their base stats must not also grow with the zone. The crater four were cut by 15–18%, so they now hit about 1.2× as hard as the pass for a hero two levels and one gear step ahead.

## Rift and skill runes (5.1.0)
- **Rift.** `genDungeon(floor)` with `floor>DFL` builds a Rift floor (`DG.rift`). `DG.aff` holds one random key of `RAF`, or two from floor 10. `fp=min(floor,5)` caps pack sizes and trap counts so deep floors stay playable. `DG.fm` keeps growing linearly with depth.
  - `spawnD` applies the affixes: `stone` is hp ×1.35, `fury` is damage ×1.25, `greed` is reward ×1.5, `swift` sets `e.sm=1.22`, a per-enemy speed factor applied in the enemy move step.
  - Floors divisible by 5 have a guardian `DG.gtype`, drawn from every `DGN` guard.
  - `dgGuardDown` always adds a way down. On the first three floors it does not count as a clear in the Rift, and it fires `delve('rguard')` instead of `'clear'`.
  - `dgs[z].deep` is the record depth. `riftCp(deep)` gives the checkpoint offered in `dgPrompt` (6, 11, 16…). `enterDungeon(f)` starts at any floor.
- **Runes.** `RUNES[s1|s2|s3]` hold the base form and two variants with `lvl`. `P.runes` is saved in `p.runes`. `runeOf(k)` returns the worn rune, or 0 if it is still locked. `setRune(k,i)` refuses locked runes. The hero mod draws the «Навыки» segment.
  - The spin now ticks from `P.spinNext`/`P.spinStep`: the base form ticks twice, «Буря» six times with a pull.
  - `ignite(e,dps)` sets `e.burnT`/`e.burnD`, ticked every 0.5 s in the enemy loop.
  - `s.slow` shots set `e.slowT`, which slows to 55% in the same move step as `e.sm`. `s.chain` calls `chainBolt`, which draws `fx` of kind `bolt`.
  - «Громовой прыжок» queues `P.after` quakes.

## Gems, sockets and sets (5.2.0)
All in `mods/hero.js`.
- **Gems.** `GEM` (ruby/sapph/emer/ame → stat and base value) × `GRADE` (×1, ×2, ×3.5). Gems are registered items `gem_<kind>_<1..3>` in the shared inventory.
  - `dropGem` is called from `rollDrop`: bosses always, champions 25%. It is also called from `chest` (tier ≥1: 40%) and `delve('rguard')`.
- **Sockets.** Items carry `so` (sockets) and `g` (gem keys or null), capped by `MAXSO`. `itemStats` adds the gem stats, so `power`, `statLines` and the ▲/▼ compare need no extra code. The load sanitiser is `sockOk`.
- **Sets.** Three `SETS` of four fixed-name pieces. `gen(r,lv)` turns 12% of epics into set pieces in zone i ≥2 or below ground. `calc()` fills `s.sets` (counts), adds the two-piece bonuses and sets `s.set4` flags.
  - Four-piece effects: «следопыт» via `dodge` → `trackT` and `dmgVs`; «пепел» via `hit` → `G.ignite` (exported by the core in 5.2); «стража» via `hurt` → a nova with `slowE`.
  - `dress()` uses the set look.

## Dungeon secrets (5.9.0)

- **Generation.** All of it lives in `genDungeon`, on the floor's seeded `R`.
  - Spare fight rooms become `'altar'` (floor ≥2, 50%, Rift 60%) or `'runes'` (floor ≥2, 40%, Rift 50%).
  - A vault (role `'vault'`, 3×3) is carved behind one wall tile of a fight, treasure or shrine room. The wall tile is recorded in `DG.cracks[] {tx,ty,room,open,x,y,hint}`, and the vault's tiles are flagged in `DG.hid` (Uint8Array).
  - Blessing shrines `{t:'bless',k}` stand in fight, treasure or shrine rooms: one a floor, two in the Rift.
- **Hidden vault.**
  - Hidden tiles stay `walk=1`, but the wall pass (`fl`, `dgFl`), the floor painter, `dgReveal`, the render cull `vis` and `dgLights` all treat them as rock.
  - `crackOpen(c)` runs once something breaks the crack: an attack hit, spin, blade dash, dodge or beam within 92 px (checked in `dgSecrets`). It:
    - turns the crack tile into floor and clears `hid`;
    - rebuilds the walls around the crack and the vault with `dgRewall` (the same rules as `genDungeon`, via `dgWtAt`);
    - drops the floor chunks that overlap the vault;
    - bumps `dgRec().sec` and fires `hook('delve','secret')`.
  - `drawCrack` draws on the wall face, or on its top when a wall below hides the face.
- **Altar.** `altarStart` sets `st:'on'` and `t1=time+30`. `dgSecrets` spawns `altarWave` (summoned elites tagged `e.oathA`) whenever none are alive. After three waves it adds a tier-2 chest with `oath:true` and fires `hook('delve','oath')`. Death, leaving the room or the timer sets `st:'fail'`.
- **Rune puzzle.** `DG.puz {room,pl[4],seq,step,s0,started,showing,fails,bad,solved}`. The order plays .75 s a rune (`puzLit`). A plate counts on entry (`q.inP` edge). A wrong plate hurts for `6+3·floor`, resets and replays. Solving unlocks the `casket` (gold ×1.5) and fires `hook('delve','runes')`. The hero mod's `chest` hook adds essence and a gem to a casket.
- **Blessings.** `BLESS` defines the kinds, `P.bless {k,t}` holds the active one and `blessOn(k)` tests it.
  - fury: ×1.3 in `pDmg`;
  - wind: ×1.25 move speed, half the dodge cooldown;
  - stone: ×.7 in `hurtPlayer`, plus thorns `hitEnemy(src,pDmg()*.35)`.
  The blessing is cleared on respawn. The `#bless` chip under the bars is driven by `uiTick`.
- **Records.** `dgs[zone]` keeps `sec`, `oath` and `runes` through the load sanitiser. The fun mod's trophies `secret5` and `oath1` read them.
- **Tests.** `__AE.dgGen(floor)` regenerates the current floor (with chunks cleared) for tests.

## Arsenal (5.8.0)

- **Data.** `SK` gains `a1`–`a3`, each with `alt` naming its slot. `ALT` maps slot to alternate, and `RUNES.a1`–`a3` hold their forms.
- **State.** `P.alt[slot]` (0/1) is saved as `p.alt`; a missing field means the base skills. `P.runes` gains a1–a3 keys. `skillOf(slot)` returns the worn id (the alternate only once its level is reached); `setAlt(slot,on)` checks the level.
- **Slot sharing.** A slot keeps its button, `P.cd[slot]`, the `skill` hook argument and the hit source `'s1'`–`'s3'`. Talents, `filt('cd')`, daily tasks and mods therefore treat an alternate as its slot.
- **`bladeDash(m)`.** `P.bd` moves 260 px in .24 s with iframes; `dashCut` hits each enemy once per dash. `P.echo` replays the path .45 s later. `P.recast` `{n,until}` lets «Тройной рывок» skip the cooldown twice, and the button gets `.recast`. Attack, dodge and skills wait while `P.bd` runs.
- **`starOrb(ru)`.** A shot with `kind:'orb'`, stepped by `orbStep` ahead of the generic shot code. It stops at dungeon walls, pulses every .25 s, the pull rune moves non-boss enemies and the nova rune bursts at the end. It is drawn by `drawOrb` in the emissive pass.
- **`aegis(ru)`.** Sets `P.shield {hp,max,t,ru,hit,t0}`. `hurtPlayer` routes damage through `shieldTake` first (the reflect rune hits `src` when it is an enemy). `aegisEnd(broke)` does the knockback flash, plus shards with the reflect rune. `pDmg` and the swing time read the inspire rune. It is drawn by `drawAegis` in the emissive pass.
- **Cleanup.** `updBlade(dt)` runs inside `updPlayer` and ends the shield on time. Zone changes clear `bd`/`echo`/`recast`, and a respawn clears all four.
- **UI.** `uiTick` swaps the button path from `SKI[id]` and the `aria-label` when the slot's skill changes. The hero mod's «Навыки» tab draws `.hr-alt` toggles that call `G.setAlt`.

## Boss phases (5.7.0)

- **Phases.** Phases are core-only, in `hitEnemy`. A boss hit that crosses 66% or 33% of `e.max` clamps hp to the threshold and calls `bossPhase(e,n)`. That function:
  - sets `e.ph`;
  - makes the boss invulnerable for 1.2 s (`e.invT`, state `'roar'`);
  - sets `enraged`;
  - swaps the attack list to `e.atks=BPH[type][n]`;
  - summons `D.summon` on phase 2.
- **Overkill rule.** Any hit with `base>=1e6` ignores both the phase clamp and the invulnerability. Tests use it for one-hit kills.
- **New attacks.** They live in `startWind`/`strike`. `startWind(e,d,force)` takes an optional forced attack. Distance fallbacks apply only to random picks. `TW` holds the wind times of the new attacks.
  - `rain` — telegraph points `e.rn`;
  - `pool` — `e.pl`, which spawn `pools[]` `{x,y,R,t,life,c,dmg,tk}` that tick every .5 s;
  - `spiral` — its own state that fires two arms with quiet `fire`;
  - `chain` — a lunge that rewinds `e.chainN` times;
  - `blink` — `e.bk`, teleport and then a .34 s melee wind;
  - `wave` — `waves[]` `{x,y,t,life,R,dmg,hit,c}` that hit a heroine on the ring without iframes or a leap.
- **Drawing.** `bossGround(vis)` draws pools, waves and every wind telegraph under the actors; it is called from `groundFx`. The emissive pass adds pool glow and a boss glow during spiral, roar and invulnerability.
- **Clearing.** `pools`, `waves` and `bossCard` are cleared on every zone change.
- **HUD.** `#bossCard` is an in-flow child of `#top`. `#top` is transformed, so `position:fixed` inside it would be relative to it. The boss bar shows the phase and has ::before/::after ticks.
- **Tests.** `__AE.pools`, `__AE.waves` and `__AE.windAtk(e,a)` are exposed for them.

## Balance (5.6.0)

- **Probe.** `tests/econ.js` measures every gold and xp source in kills of its zone: kills, invasion, thief, starfall, contracts, daily tasks, dungeon chests, guardians and Rift floors. It also measures what sinks cost in minutes of killing. The corridors are in tests/README.md.
- **Changes.** Only constants changed:
  - quests: the `rewards()` B table and an xp multiplier `xm` that follows zone kill xp (`1+i*1.5`); `dRw` xp;
  - world: `reward()` gold base and xp, the thief at k=1 with `rew*2`, starfall gold chance .28 and xp;
  - core: guardian xp `200+i*450`, Rift guardian `1+.03*floor`, Rift floor xp `(60+i*90)*(1+.06*(nf-DFL))`;
  - hero: `upCost` `1+lv/7`; `enchCost` and `punchCost` scale with `1+lv/20`.
- **Guard.** A quick smoke block in the ash fields guards the corridors with wider bounds.

## Effects polish (5.5.0)

- **Core fx.** New `fx` kinds:
  - `flame` — the fire whirl ring;
  - `meteor` — a fireball falling during the jump;
  - `strike` — lightning from the sky with cracks on the ground.

  They are drawn by `drawFx` in the emissive pass. The blade storm's three orbiting blades are drawn with the spin; `P.bladeF` flashes them on each tick.
- **Scorch.** `scorch[]` holds meteor craters. There are at most 6 and each lives 6 s. They are drawn by `groundFx` in the ground pass before the mod `ground` hook, together with the ice crust under enemies with `slowT`. Their embers glow in the emissive pass, and the list is cleared on zone change.
- **Ice spark.** Player frost shots get `drawShard`, a rotated crystal, plus a rime trail and shards on hit.
- **Tests.** `__AE.scorch` and `__AE.fx` are exposed for tests.
- **World mod:**
  - `fade` is the collapsing rift after a won invasion;
  - `marks[]` are star impact marks, at most 8, each living 4 s;
  - the thief's bag is pushed as a draw object behind it;
  - the caravan's wheels turn and its lantern lights the ground;
  - the merchant has a staff that waves when the heroine is near;
  - `petLook` scales the wolf and lightens its fur with its level.

## Enchanting and daily tasks (5.4.0)

- **Mod bus.** `G.emit(name, ...args)` calls the hook `name` on every mod that has it. It accepts only names that start with `on` and a capital letter, so a mod can't fire core hooks such as `update`. The world mod sends `onWorldEvent(kind)` when an event is won: an invasion closed, a starfall over, the thief caught, the first purchase from a caravan.
- **Enchanting (hero mod).** An equipped item with affixes can reroll one affix. `enchRoll` draws two candidates from the slot's affix pool, minus the stats on the item's other affixes, and they are stored as `it.eo={i,o}` until the player picks one or keeps the old affix. The first reroll locks the item to that affix (`it.ek`). `it.rc` counts rerolls and raises the cost (`enchCost`). The load sanitiser (`okE`) checks all three fields.
- **Daily tasks (quests mod).** `S.daily={d,t,b}`. `d` is the local date key. `t` holds three tasks drawn with a seeded `G.rng` from the date, so the set is the same all day; floors, chests and events need levels 6, 6 and 4. Progress comes from the existing hooks `kill`, `collect`, `perfect`, `skill`, `chest`, `delve('floor')`, contract turn-ins and `onWorldEvent`. Rewards are claimed in the journal tab, whose `click` now handles `dclaim` and `dbonus`. `b` marks the day chest.

## World events and the companion: the world mod (5.3.0)
`mods/world.js` (id `world`; `dungeon:['update','draw','interact']`).
- **Companion.** A wolf `pet`, drawn by the core's `drawWolf` (exported in 5.3). `S.pet` is 0 (not met), 1 (follows) or 2 (waits by the fire). From level 4 it sits by the camp fire. It is offered through the camp NPC's `npcChoices` («Чей это волчонок?») or by walking up to it, never as a popup. A one-time toast hints at it.
  - It targets the nearest engaged enemy within 300 of the player and bites every 0.9 s for `pDmg×(0.32+0.03·lvl)`, src `pet` (no procs). It howls every 14 s, stunning ordinary enemies for 1 s.
  - Its level is `1+⌊√(kills/5)⌋`, capped at 10. It teleports when more than 650 away or inside a dungeon wall.
- **Events.** One at a time, overworld only, 150–270 s apart. They start only 450 or more from camp, with no boss fighting.
  - `inv`: three waves from `zonePool` (the zone's non-boss types at `zone()`), tagged `e.wev`.
  - `star`: meteors with a ground telegraph of 1.15 s; they hurt the player and enemies and drop loot.
  - `car`: a trader with one-time offers via `G.dialog` (keep:true).
  - `thief`: a `raider` copy with `aggro:0`. Its idle walk target is steered away from the player every frame. It fades with `e.dead=.001` (no rewards) when time runs out.
  - Rewards go through `G.drop`, gems are found by `gem_*` keys in `G.ITEM`, plus `gainXP`. The overlay draws a banner at the top left.
