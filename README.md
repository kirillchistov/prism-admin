# PriSMB

Репозиторий продукта. Документы, расчётное ядро и тонкий демо-экран дашборда.

- `docs/` — краткий PRD и основные шаги
-- Очередь итераций: [docs/prismb-prd-iterations.md](docs/prismb-prd-iterations.md)
-- Каналы: [docs/prismb-prd-step-1.md](docs/prismb-prd-step-1.md)
-- Источники: [docs/prismb-prd-step-2.md](docs/prismb-prd-step-2.md)
-- Кабинет: [docs/prismb-prd-step-3.md](docs/prismb-prd-step-3.md)
-- Прайс 2ГИС: [docs/prismb-prd-step-4.md](docs/prismb-prd-step-4.md)
-- Бриф: [docs/prismb-prd-step-5.md](docs/prismb-prd-step-5.md), [docs/prismb-prd-step-11.md](docs/prismb-prd-step-11.md)
-- План: [docs/prismb-prd-step-6.md](docs/prismb-prd-step-6.md), [docs/prismb-prd-step-12.md](docs/prismb-prd-step-12.md)
-- Разбор: [docs/prismb-prd-step-7.md](docs/prismb-prd-step-7.md)
-- Экран: [docs/prismb-prd-step-8.md](docs/prismb-prd-step-8.md), [docs/prismb-prd-step-9.md](docs/prismb-prd-step-9.md)
-- Лендинг: [docs/prismb-prd-step-10.md](docs/prismb-prd-step-10.md), [docs/prismb-prd-step-13.md](docs/prismb-prd-step-13.md)
-- Решение на экранах: [docs/prismb-prd-step-14.md](docs/prismb-prd-step-14.md)
-- Выбор сценария: [docs/prismb-prd-step-15.md](docs/prismb-prd-step-15.md)
-- Дашборд: [docs/prismb-prd-step-16.md](docs/prismb-prd-step-16.md), [docs/prismb-prd-step-17.md](docs/prismb-prd-step-17.md)
-- Записи: [docs/prismb-prd-step-18.md](docs/prismb-prd-step-18.md), [docs/prismb-prd-step-19.md](docs/prismb-prd-step-19.md), [docs/prismb-prd-step-22.md](docs/prismb-prd-step-22.md), [docs/prismb-prd-step-23.md](docs/prismb-prd-step-23.md), [docs/prismb-prd-step-24.md](docs/prismb-prd-step-24.md)
-- Текст подрядчику: [docs/prismb-prd-step-20.md](docs/prismb-prd-step-20.md)
-- Демо: [docs/prismb-prd-step-21.md](docs/prismb-prd-step-21.md)
-- Неделя: [docs/prismb-prd-step-25.md](docs/prismb-prd-step-25.md), [docs/prismb-prd-step-26.md](docs/prismb-prd-step-26.md).
-- Каталог: [docs/prismb-prd-step-27.md](docs/prismb-prd-step-27.md), [docs/prismb-prd-step-28.md](docs/prismb-prd-step-28.md), [docs/prismb-prd-step-29.md](docs/prismb-prd-step-29.md), [docs/prismb-prd-step-30.md](docs/prismb-prd-step-30.md), [docs/prismb-prd-step-31.md](docs/prismb-prd-step-31.md), [docs/prismb-prd-step-32.md](docs/prismb-prd-step-32.md), [docs/prismb-prd-step-33.md](docs/prismb-prd-step-33.md), [docs/prismb-prd-step-34.md](docs/prismb-prd-step-34.md).
-- Кейсы и возврат: [docs/prismb-prd-step-35.md](docs/prismb-prd-step-35.md), [docs/prismb-prd-step-36.md](docs/prismb-prd-step-36.md), [docs/prismb-prd-step-37.md](docs/prismb-prd-step-37.md), [docs/prismb-prd-step-38.md](docs/prismb-prd-step-38.md), [docs/prismb-prd-step-39.md](docs/prismb-prd-step-39.md), [docs/prismb-prd-step-40.md](docs/prismb-prd-step-40.md), [docs/prismb-prd-step-41.md](docs/prismb-prd-step-41.md), [docs/prismb-prd-step-42.md](docs/prismb-prd-step-42.md), [docs/prismb-prd-step-43.md](docs/prismb-prd-step-43.md), [docs/prismb-prd-step-44.md](docs/prismb-prd-step-44.md), [docs/prismb-prd-step-45.md](docs/prismb-prd-step-45.md), [docs/prismb-prd-step-46.md](docs/prismb-prd-step-46.md), [docs/prismb-prd-step-47.md](docs/prismb-prd-step-47.md), [docs/prismb-prd-step-48.md](docs/prismb-prd-step-48.md).

- `forecast/` — ядро на TypeScript, без React. Считает звонки для сегмента А. Из корня: `make test` и `make check`. Один раз `make hooks` ставит эти же команды перед коммитом.

- `app/` — тонкий экран того же расчёта. Один раз `npm install` в `app`, затем из корня `make demo`. Публикация на GitHub Pages: [https://kirillchistov.github.io/prism-admin/](https://kirillchistov.github.io/prism-admin/). Локально адреса остаются с корня. 

- Пока в архиве:
-- `archive/phone-mvp/` — замороженный макет: посты, GMB, отзывы. К ядру не подключён.
-- `archive/static/` — ранние `full.html`, `script.js`, `style.css`.

