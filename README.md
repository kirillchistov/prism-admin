# PriSMB

Репозиторий продукта. Приложения здесь пока нет: есть документы и расчётное ядро.

- `docs/` — PRD и шаги. Текущий контракт демо: [docs/prismb-prd-step-1.md](docs/prismb-prd-step-1.md).
- `forecast/` — ядро на TypeScript, без React. Считает звонки для сегмента А. Проверка: `npm test` и `npm run check` из этой папки.
- `app/` — появится позже как тонкий клиент `buildLocalForecast`. Это не развитие телефонного макета и пока не перенос в `next-admin-dash`.
- `archive/phone-mvp/` — замороженный макет в телефонной рамке: посты, GMB, отзывы. К ядру не подключён.
- `archive/static/` — ранние `full.html`, `script.js`, `style.css`.

`roadmap/loopwise-site.zip` к демо не относится и в архив не переносился.
