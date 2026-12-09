# econuom

Сайт аренды автомобилей **econuom** (юрлицо MB Baltra, Klaipėda): публичная часть на LT/EN с каталогом
авто, онлайн-бронированием и админ-панелью для менеджеров.

Архитектура и соглашения — в [`CLAUDE.md`](./CLAUDE.md). Что должен предоставить владелец — в [`TODO.md`](./TODO.md).

> Статус: **все фазы готовы** (3D исключено по решению владельца). Сайт работает на
> https://www.econuom.lt; что осталось сделать владельцу — в [`TODO.md`](./TODO.md).

## Что умеет сайт

- **Публичная часть (LT / EN):** посуточная аренда Toyota Prius в Клайпеде для частных клиентов — главная,
  каталог с фильтрами (поколение Prius, свободные даты, цена), страница
  автомобиля с галереей, тарифами и календарём занятости, контакты, условия аренды, политика
  конфиденциальности и cookies.
- **Онлайн-заявка:** аренда от 1 суток (выдача и возврат в 10:00 — меняется в админке), цена по лучшему
  тарифу (сутки / неделя / месяц),
  письма клиенту и менеджеру. Заявка не занимает даты — машину занимает только подтверждённая бронь.
- **Админка** (`/admin`, LT): заявки и брони (подтвердить / отклонить / отменить, CSV), ручные брони
  по телефону, календарь автопарка с блокировками, автомобили (фото, цены, условия, архив),
  категории, настройки (тарифы, контакты, часы работы, реквизиты), пользователи.
- **SEO:** canonical + hreflang, карта сайта, robots, карточки для соцсетей, разметка schema.org.
- **Cookies:** баннер с выбором; карта Google и аналитика — только после согласия.

## Документы для владельца

| Документ                                             | О чём                                                |
| ---------------------------------------------------- | ---------------------------------------------------- |
| [`docs/SUPABASE_SETUP.md`](./docs/SUPABASE_SETUP.md) | база данных: создание проекта, обновления (миграции) |
| [`docs/EMAIL_SETUP.md`](./docs/EMAIL_SETUP.md)       | письма о заявках (Resend)                            |
| [`docs/ADMIN_SETUP.md`](./docs/ADMIN_SETUP.md)       | входы в админку и работа с ней                       |
| [`docs/SEO_SETUP.md`](./docs/SEO_SETUP.md)           | Google Search Console, карточка в Картах, аналитика  |

## Локальный запуск

Требования: Node.js ≥ 20.18, npm, Docker (для локального Supabase).

```bash
npm install
cp .env.example .env.local   # заполните значения
npm run db:start             # локальный Supabase; выведет URL и ключи → впишите их в .env.local
npm run seed:admin           # создаст админа из SEED_ADMIN_* в .env.local
npm run dev                  # http://localhost:3000, Supabase Studio — http://127.0.0.1:54323
```

Миграции и seed применяются автоматически при `npm run db:start` / `npm run db:reset`.

| Скрипт                        | Что делает                                     |
| ----------------------------- | ---------------------------------------------- |
| `npm run dev`                 | dev-сервер (Turbopack)                         |
| `npm run build` / `npm start` | production-сборка и запуск                     |
| `npm run check`               | typecheck + ESLint + проверка ключей переводов |
| `npm run test:unit`           | unit-тесты: расчёт цены, календарь, форматы    |
| `npm run test:e2e`            | Playwright: сценарии сайта + доступность (axe) |
| `npm run format`              | Prettier (с сортировкой Tailwind-классов)      |
| `npm run db:reset`            | пересоздать локальную БД: миграции + seed      |
| `npm run db:test`             | pgTAP-тесты БД (RLS, защита от двойных броней) |
| `npm run db:types`            | перегенерировать TypeScript-типы БД            |
| `npm run seed:admin`          | создать / повысить пользователя админки        |

## Тесты и качество

| Уровень                   | Где                       | Как запустить                                |
| ------------------------- | ------------------------- | -------------------------------------------- |
| Unit                      | `tests/unit`              | `npm run test:unit`                          |
| База (RLS, двойные брони) | `supabase/tests/database` | `npm run db:test` (нужен `npm run db:start`) |
| E2E + a11y                | `tests/e2e`               | `npm run build && npm run test:e2e`          |

E2E-тесты сами запускают production-сборку на `:3100` и проверяют на компьютере и телефоне (Pixel 7):
главную, каталог → страницу авто, переключение языка, юридические страницы, 404, редиректы, вход
в админку, robots / sitemap / OG, cookie-баннер и карту, **отправку заявки** и доступность (axe,
WCAG 2.1 AA). Против живого сайта (только чтение, заявка не создаётся):

```bash
E2E_BASE_URL=https://www.econuom.lt npm run test:e2e
```

Lighthouse (мобильный профиль, локальная production-сборка): Performance 90–98, LCP 1,1 с,
Accessibility / Best Practices 100. Бюджеты — в `CLAUDE.md`.

## URL-структура

| LT (по умолчанию)                       | EN                            |
| --------------------------------------- | ----------------------------- |
| `/`                                     | `/en`                         |
| `/automobiliai`, `/automobiliai/[slug]` | `/en/cars`, `/en/cars/[slug]` |
| `/salygos`                              | `/en/terms`                   |
| `/kontaktai`                            | `/en/contacts`                |
| `/privatumo-politika`                   | `/en/privacy-policy`          |
| `/slapukai`                             | `/en/cookies`                 |
| `/admin`                                | — (только LT)                 |

## Настройка Supabase (production)

👉 **Подробная пошаговая инструкция для владельца (без командной строки):
[`docs/SUPABASE_SETUP.md`](./docs/SUPABASE_SETUP.md).**

Кратко для разработчика:

1. Новый проект в регионе **Central EU (Frankfurt)**; Data API и схема `public` — по умолчанию.
2. Схема + seed одним файлом: вставить [`supabase/production-setup.sql`](./supabase/production-setup.sql)
   в _SQL Editor_ → **Run** (одна транзакция; повторный запуск безопасно отказывается; миграции
   помечаются применёнными для CLI). Альтернатива через CLI:
   `npx supabase link --project-ref <ref> && npx supabase db push --include-seed`.
3. _Authentication_: выключить **Allow new users to sign up**, задать **Site URL**.
4. В Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable),
   `SUPABASE_SERVICE_ROLE_KEY` (secret, Sensitive), `NEXT_PUBLIC_SITE_URL` → Redeploy.
5. Пользователи админки: `npm run seed:admin` (с production-ключами в `.env.local`), менеджер —
   `npm run seed:admin -- --email … --password … --name … --role manager`.
6. Новые миграции после установки — `npx supabase db push` (или вставить новый файл миграции в
   _SQL Editor_). `production-setup.sql` — только для **нового** проекта; он пересобирается
   `npm run db:bundle`, а `npm run check` проверяет, что он актуален.

**Структура БД.** Категории, справочник марок/моделей, автомобили (характеристики, опции,
условия, цены — JSONB с zod-валидацией), фото,
брони, блокировки, настройки. Защита от двойных броней — exclusion constraint в Postgres
(`car_occupancy`), работает даже при одновременных заявках. Подробности — в `CLAUDE.md`.

## Деплой на Vercel (кратко)

1. Импортируйте репозиторий в Vercel. Фреймворк (`nextjs`) и регион функций (`fra1`, Франкфурт —
   ближе всего к Литве и к Supabase EU) зафиксированы в `vercel.json`, поэтому настройка
   _Framework Preset_ в панели не важна. В _Build and Deployment_ не включайте ручные
   переопределения Build Command / Output Directory.
2. В _Settings → Environment Variables_ добавьте переменные из `.env.example`
   (как минимум `NEXT_PUBLIC_SITE_URL` и ключи Supabase).
3. Подключите домен и обновите `NEXT_PUBLIC_SITE_URL`.

Письма о бронированиях (Resend) — пошагово в [`docs/EMAIL_SETUP.md`](./docs/EMAIL_SETUP.md).
Для локальной отладки писем задайте `EMAIL_PREVIEW_DIR=./.emails` — каждое письмо сохранится
как `.html` / `.txt` (ключ Resend не нужен).

## Бренд

Логотип econuom (2026-12-09, вариант «Lapas»): чёрная строчная «e» с белым листочком (экономичные гибриды) —
**всегда на янтарной плитке #F2A900**, во всех версиях; рядом слово econuom (Archivo, ширина 112, ExtraBold);
подпись «EKONOMINIŲ AUTOMOBILIŲ NUOMA» — Archivo SemiBold. Файлы в `public/brand/` (всё в кривых, шрифт
Archivo — SIL OFL):

| Файл                                            | Где использовать                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------------- |
| `logo.svg` / `logo-on-dark.svg`                 | основной, с подписью «EKONOMINIŲ AUTOMOBILIŲ NUOMA» — светлый / тёмный фон |
| `logo-compact.svg` / `logo-compact-on-dark.svg` | без подписи (шапка, мелкие размеры) — чёрное / белое слово                 |
| `logo-vertical-on-dark.svg`                     | вертикальный — спина куртки, двери машины                                  |
| `logo-mark.svg` / `logo-mark-dark.svg`          | знак — аватар, иконка, вышивка; чёрная плитка — на янтарном фоне           |
| `logo-mono-dark.svg` / `logo-mono-light.svg`    | одноцветные (чёрный / белый; «e» и листочек вырезаны) — штампы, гравировка |
| `logo-email.png`                                | шапка писем (почтовые программы не показывают SVG)                         |

Правила: знак не отделять от плитки и не красить в цвет текста; на янтарном фоне — чёрная плитка или
одноцветный чёрный; не растягивать, без теней и контуров.
Пересобрать: `scripts/build-logo.py` (инструкция в начале файла), затем `node scripts/build-logo-png.mjs`
(apple-icon и PNG для писем).
