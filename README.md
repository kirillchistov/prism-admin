# PriSMB

Репозиторий продукта. Документы, расчётное ядро и тонкий экран того же расчёта.

- `docs/` — PRD и шаги. Очередь итераций: [docs/prismb-prd-iterations.md](docs/prismb-prd-iterations.md). Каналы: [docs/prismb-prd-step-1.md](docs/prismb-prd-step-1.md). Источники: [docs/prismb-prd-step-2.md](docs/prismb-prd-step-2.md). Кабинет: [docs/prismb-prd-step-3.md](docs/prismb-prd-step-3.md). Прайс 2ГИС: [docs/prismb-prd-step-4.md](docs/prismb-prd-step-4.md). Бриф: [docs/prismb-prd-step-5.md](docs/prismb-prd-step-5.md). План: [docs/prismb-prd-step-6.md](docs/prismb-prd-step-6.md). Разбор: [docs/prismb-prd-step-7.md](docs/prismb-prd-step-7.md). Экран: [docs/prismb-prd-step-8.md](docs/prismb-prd-step-8.md). Факты на экране: [docs/prismb-prd-step-9.md](docs/prismb-prd-step-9.md). Лендинг и оболочка: [docs/prismb-prd-step-10.md](docs/prismb-prd-step-10.md). Свой бриф на экранах: [docs/prismb-prd-step-11.md](docs/prismb-prd-step-11.md). Текст плана: [docs/prismb-prd-step-12.md](docs/prismb-prd-step-12.md). Лендинг про результат: [docs/prismb-prd-step-13.md](docs/prismb-prd-step-13.md). Решение на экранах: [docs/prismb-prd-step-14.md](docs/prismb-prd-step-14.md). Выбор сценария: [docs/prismb-prd-step-15.md](docs/prismb-prd-step-15.md). Карточки дашборда: [docs/prismb-prd-step-16.md](docs/prismb-prd-step-16.md). Карточки остальных экранов: [docs/prismb-prd-step-17.md](docs/prismb-prd-step-17.md). Лист записи: [docs/prismb-prd-step-18.md](docs/prismb-prd-step-18.md). Запись за неделю: [docs/prismb-prd-step-19.md](docs/prismb-prd-step-19.md).
- `forecast/` — ядро на TypeScript, без React. Считает звонки для сегмента А. Из корня: `make test` и `make check`.
- `app/` — тонкий экран того же расчёта. Один раз `npm install` в `app`, затем из корня `make demo`. Это не телефонный макет и не `next-admin-dash`.
- `archive/phone-mvp/` — замороженный макет в телефонной рамке: посты, GMB, отзывы. К ядру не подключён.
- `archive/static/` — ранние `full.html`, `script.js`, `style.css`.

`roadmap/loopwise-site.zip` к демо не относится и в архив не переносился.
