# Карта сайта Golden Handyman

Все пути ниже отсчитываются от [web/](../web/). Команды тоже выполняются там. Правила работы с Next.js см. в [AGENTS.md](../web/AGENTS.md).

## Где искать страницу

- Главная открывается через `src/app/page.tsx`. В `content/paths.json` перечислены 187 адресов, включая главную. Остальные адреса из списка обрабатывает `src/app/[...slug]/page.tsx`. У `/partners/` своя страница. Сборка проверяет 188 страниц в `scripts/parity/build.ts`.
- `src/content/pages.ts` читает тексты и стили. Правки из CRM загружает `src/server/page-edits.ts`. Для разметки поисковых систем смотрите `src/content/schema.ts`, для карты сайта — `src/lib/sitemaps.ts`.
- Старые адреса зависят от `src/proxy.ts`, `src/lib/legacy.ts` и `redirects.json`. Сохраняйте параметры ссылок, завершающие слеши, перенаправления и ответы для удалённых страниц.
- Для браузера есть отдельная сборка. Файл `scripts/performance/browser.ts` использует `src/browser/public.tsx`, `navigation.ts` и Preact, даже если прямого импорта из страницы нет.

## От заявки до оплаты

1. `src/components/LeadForm.tsx` проверяет доступность формы через `GET /api/lead` и отправляет её через `POST /api/lead`. Поля контакта задаёт `ContactFields.tsx`. Время для записи приходит через `/api/booking` из `src/server/booking.ts`.
2. В `src/server/leads/` режим задаёт `runtime.ts`, запрос проверяют `http.ts` и `input.ts`. Очередь `queue.ts` сохраняет заявку и фотографии в SQLite. Повтор с тем же номером и другими данными может получить ответ 409.
3. `delivery.ts` отправляет заявку в CRM через `POST /api/v1/leads/intake`. После получения `jobId` отправляет фотографии через `POST /api/v1/leads/{id}/photos`. Не меняйте `externalRef`, `Idempotency-Key` и порядок записи результата. От них зависит защита от дублей. В режиме `--watch` скрипт `scripts/lead-worker.ts` проверяет очередь с паузой 15 секунд.
4. Получение заявки ещё не подтверждает визит. Смета, этапы работы, счёт и оплата ведутся в репозитории `tgh-crm`. В его `src/server/services/` начинайте с `contacts.ts`, `estimate-writes.ts`, `job-writes.ts`, `invoice-writes.ts` и `invoice-ledger.ts`.

## Связь с CRM

- `src/server/site-api.ts` читает из `/api/v1/site/` работы, отзывы, цены услуг (`service-prices`) и тексты (`pages`). Для записи на время используются отдельные `prices` и `availability`. Чтение фотографий связано с `src/server/photos/feed.ts`.
- `src/server/service-prices.ts` проверяет данные. `src/content/service-prices.ts` связывает цену с услугой и её текстом. `src/content/assistant-guide.ts` готовит `/llms.txt`. В обоих случаях `withAmounts` в `src/lib/service-price.ts` пропускает строку при нехватке хотя бы одной суммы. Правила запасного текста у каждого свои.
- CRM читает исходники страниц по `GET /api/page-copy`. При включённом чтении и настроенной защите `scripts/start.ts` раз в 20 секунд вызывает локальный `POST /api/site/refresh?feed=pages`. Внешнюю доступность этого пути не предполагаем. Не меняйте проверку доступа и настройки публикации.

## Локальная проверка

Нужны Node.js 24.5+ и pnpm 11.25.0. В чистой копии без рабочих настроек оставьте `SITE_ENV` пустым, задайте `CRM_PUBLIC_READS=off`, оставьте отправку заявок выключенной. Из корня выполните `cd web`, затем `pnpm install --frozen-lockfile`. Для просмотра используйте `pnpm dev`.

Проверяйте по порядку — `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm e2e`. Если временный путь на macOS содержит ссылку, перед тестами выполните `export TMPDIR="$(cd "$TMPDIR" && pwd -P)"`. Playwright использует Chromium и два локальных сервера на портах 3100 и 3106. В деморежиме заявка остаётся в памяти. Для тестовых адресов используйте домен `example.invalid`. См. [инструкцию](../web/README.md) и [правила проверки форм](../web/docs/a9/README.md).
