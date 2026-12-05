# PriSMB — шаг 23. Несколько записей недель

5 декабря 2026

Продолжение [шага 22](prismb-prd-step-22.md) и первые два пункта [следующей очереди](prismb-prd-iterations.md). Шесть вопросов брифа не менялись. Тексты лендинга не менялись. Расчёт сценария не менялся.

Лист добавляет запись, а не заменяет предыдущую. Для примера оптики под неделями плана могут стоять две строки факта: «2ГИС»: 2 000 ₽ и 3 звонков, затем «2ГИС»: 1 500 ₽ и 1 звонков. В неделях плана остаются 10 000 ₽ и диапазон 6–34. Пустая форма числом не заполняется и уже внесённые строки не стирает. Чужой канал категории фактом не становится, остальные записи при этом остаются. В текст подрядчику эти строки не входят.

После «Посчитать» на брифе видны недели и лист выбранного сценария и тот же проход: расчёт, сценарий, план, лист. Новый расчёт уже внесённые записи сохраняет.

Адрес [https://kirillchistov.github.io/prism-admin/](https://kirillchistov.github.io/prism-admin/) уже открывает этот экран. Локально адреса остаются с корня.

Перед коммитом `make test` и `make check` запускает хук. Его ставит `make hooks`.

Дальше — две очереди в [рамке](prismb-prd-iterations.md): прочитать запись, затем то же чтение на продажах и лидах.

## Файлы этого коммита

- `docs/prismb-prd-step-22.md` — ссылка сюда
- `docs/prismb-prd-step-23.md`
- `docs/prismb-prd-iterations.md`
- `README.md`
- `Makefile`
- `.githooks/pre-commit`
- `forecast/src/types.ts`
- `forecast/src/week.ts`
- `forecast/src/week.test.ts`
- `forecast/src/scenarios.ts`
- `forecast/src/index.ts`
- `app/src/render.ts`
- `app/src/render.test.ts`
- `app/src/plan-text.test.ts`
- `app/src/pages.ts`
- `app/src/pages.test.ts`
- `app/src/main.ts`
