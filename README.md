# PriSMB

Репозиторий продукта. Приложения здесь пока нет: есть документы и расчётное ядро.

- `docs/` — PRD и шаги. Каналы и исход: [docs/prismb-prd-step-1.md](docs/prismb-prd-step-1.md). Источники: [docs/prismb-prd-step-2.md](docs/prismb-prd-step-2.md). Сумма из кабинета: [docs/prismb-prd-step-3.md](docs/prismb-prd-step-3.md).
- `forecast/` — ядро на TypeScript, без React. Считает звонки для сегмента А. Из корня: `make test` и `make check`.
- `app/` — появится позже как тонкий клиент `buildLocalForecast`. Это не развитие телефонного макета и пока не перенос в `next-admin-dash`.
- `archive/phone-mvp/` — замороженный макет в телефонной рамке: посты, GMB, отзывы. К ядру не подключён.
- `archive/static/` — ранние `full.html`, `script.js`, `style.css`.

`roadmap/loopwise-site.zip` к демо не относится и в архив не переносился.
