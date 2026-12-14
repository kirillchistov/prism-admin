# PriSMB — шаг 34. Вход

14 декабря 2026

Продолжение [шага 33](prismb-prd-step-33.md). Шесть вопросов брифа не менялись. Ядро расчёта не менялось. Пример, сценарий и план открываются без входа.

Аккаунт на профиле пишет почту и пароль в уже существующую базу Neon Auth проекта Vercel `second-project`. Новая база не создавалась. Адрес входа берётся из `VITE_NEON_AUTH_URL`. Пароль базы и токен в репозиторий и на экран не попадают.

Пока адреса нет, профиль говорит, что вход ещё не подключён. Расчёт от входа не меняется.

## Файлы этого коммита

- `docs/prismb-prd-step-34.md`
- `docs/prismb-prd-iterations.md`
- `README.md`
- `app/.env.example`
- `app/package.json`
- `app/package-lock.json`
- `app/src/account.ts`
- `app/src/main.ts`
- `app/src/pages.ts`
- `app/src/pages.test.ts`
- `app/src/style.css`
- `.gitignore`
