import { channelsFor, formatRub, MEDICAL_AD_WARNING } from "../../forecast/src/index.ts";
import { renderForecast, renderPlan } from "./render.ts";
import { APP_ROUTES, pageFromPath } from "./routes.ts";
import type { PageId } from "./routes.ts";
import { SAMPLE_BRIEF, sampleExplanation, sampleForecast, sampleTest } from "./sample.ts";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function tag(label: string, kind: string): string {
  return `<span class="tag" data-kind="${escapeHtml(kind)}">${escapeHtml(label)}</span>`;
}

const EXAMPLE = tag("пример, не замер", "example");

function banner(): string {
  return `<p class="banner">Пример: оптика, ${formatRub(SAMPLE_BRIEF.monthlyBudgetRub)} в месяц, ${SAMPLE_BRIEF.horizonWeeks} недель. Кабинета и замеров нет. ${EXAMPLE}</p>`;
}

function kpi(title: string, value: string, note: string): string {
  return `<article class="kpi"><p>${escapeHtml(title)}</p><strong>${escapeHtml(value)}</strong><p class="kpi-note">${note}</p></article>`;
}

function landing(): string {
  return `<div class="landing">
    <header class="topbar">
      <a class="brand" href="/">PriSMB</a>
      <a class="btn" href="/demo">Демо</a>
    </header>
    <section class="hero">
      <p class="pill">Независимый советник для сети точек</p>
      <h1>Куда отдать следующий бюджет, не обещая выручку</h1>
      <p class="lede">PriSMB считает звонки, ставит метку у каждой цифры и может сказать «не тратить». Цифру считает не чат.</p>
      <div class="hero-actions">
        <a class="btn" href="/demo">Разобрать свой бюджет</a>
        <a class="btn btn-ghost" href="/dashboard">Смотреть пример</a>
      </div>
    </section>
    <section class="section">
      <h2>Знакомо?</h2>
      <div class="cards cards-3">
        <article class="panel"><h3>Деньги уходят, а что они принесли — неясно</h3><p>Показываем диапазон звонков и метку. Выручку с рекламы не рисуем.</p></article>
        <article class="panel"><h3>На эксперимент жалко весь бюджет</h3><p>Читаемый тест ограничен порогом канала. Остаток не раздаём по другим площадкам.</p></article>
        <article class="panel"><h3>Чужой отчёт нечем проверить</h3><p>Факт — только то, что назвал собственник: расход, звонки или сумма из кабинета.</p></article>
      </div>
    </section>
    <section class="section section-muted">
      <h2>Что умеет это демо</h2>
      <div class="cards cards-3">
        <article><h3>Метки</h3><p>Факт, допущение, бенчмарк или правило. Голой цифры на экране нет.</p></article>
        <article><h3>Один канал или отказ</h3><p>Если порог выше бюджета или срок короче четырёх недель, рекламу не запускаем.</p></article>
        <article><h3>План на недели</h3><p>Выбранный сценарий раскладывается на действия. Новой цели план не назначает.</p></article>
      </div>
    </section>
    <footer class="footer"><strong>PriSMB</strong><p>Считаем звонки. Выручку не обещаем.</p></footer>
  </div>`;
}

function demoForm(): string {
  return `<form id="brief" class="panel">
    <label>Точки<select name="category"><option value="optics">Оптика</option><option value="clinic">Клиника</option><option value="autoservice">Автосервис</option><option value="fitness">Фитнес</option></select></label>
    <label>Бюджет в месяц, ₽<input name="monthlyBudgetRub" type="number" min="0" step="1" value="100000" required /></label>
    <label>Горизонт, недели<input name="horizonWeeks" type="number" min="1" step="1" value="8" required /></label>
    <label>2ГИС, Москва, группа<select name="priceGroup"><option value="">Не знаю</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select></label>
    <fieldset><legend>Уже тратите</legend>
      <label>Канал<select name="currentChannel"><option value="">Нет</option></select></label>
      <label>Расход в месяц, ₽<input name="currentSpendRub" type="number" min="0" step="1" /></label>
      <label>Звонки в месяц, если считали<input name="currentCalls" type="number" min="0" step="1" /></label>
    </fieldset>
    <fieldset><legend>Кабинет Яндекс Бизнеса</legend>
      <label>Сумма за весь срок, ₽<input name="cabinetPriceRub" type="number" min="1" step="1" /></label>
      <label>Срок, дни<select name="cabinetTermDays"><option value="">Не показывал</option><option value="90">90</option><option value="180">180</option><option value="360">360</option></select></label>
    </fieldset>
    <button class="btn" type="submit">Посчитать</button>
    <p id="error" role="alert"></p>
  </form>`;
}

function dashboard(): string {
  const forecast = sampleForecast();
  const test = sampleTest(forecast);
  const explained = sampleExplanation(forecast).filter((item) => item.scenarioId === "test_one_channel");
  const spend = explained[0];
  const calls = explained[1];
  if (!spend || !calls) {
    throw new Error("У примера нет строк расхода и звонков");
  }
  const warnings = test.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
  return `${banner()}
    <header class="page-head"><h1>Пример оптики</h1><p>Тот же расчёт, что в брифе. Это не отчёт кабинета.</p></header>
    <section class="kpis">
      ${kpi("Бюджет примера", formatRub(SAMPLE_BRIEF.monthlyBudgetRub), EXAMPLE)}
      ${kpi("Расход теста", formatRub(test.spendRub), tag(spend.label, spend.tag.kind))}
      ${kpi("Звонки", calls.text, tag(calls.label, calls.tag.kind))}
      ${kpi("Не раздаём", formatRub(test.unspentRub), tag(spend.label, spend.tag.kind))}
    </section>
    <div class="split">
      <section class="panel">${renderPlan(forecast, "test_one_channel")}</section>
      <section class="panel"><h2>Предупреждения</h2><ul class="warnings">${warnings}</ul></section>
    </div>`;
}

function sales(): string {
  const test = sampleTest();
  return `${banner()}
    <header class="page-head"><h1>Продажи</h1><p>Заказов и выручки в демо нет. Рядом с тестом виден потолок потерь.</p></header>
    <section class="kpis">
      ${kpi("Потолок потерь", formatRub(test.lossCeilingRub), EXAMPLE)}
      ${kpi("Не раздаём", formatRub(test.unspentRub), EXAMPLE)}
    </section>`;
}

function leads(): string {
  const calls = sampleExplanation().find((item) => item.scenarioId === "test_one_channel" && item.text.includes("звонк"));
  return `${banner()}
    <header class="page-head"><h1>Лиды</h1><p>Отдельной воронки нет. В демо лид — это звонок, и только если его посчитали.</p></header>
    <article class="panel"><p>${escapeHtml(calls?.text ?? "Звонки не считаем.")} ${calls ? tag(calls.label, calls.tag.kind) : ""}</p></article>`;
}

function traffic(): string {
  const rows = channelsFor("optics")
    .map((channel) => {
      const blocked = channel.citations.some((citation) => citation.blocksTest);
      return `<tr><td>${escapeHtml(channel.name)}</td><td>${escapeHtml(formatRub(channel.minimumReadableSpendRub))}</td><td>${blocked ? "закрыт" : "можно проверить"}</td></tr>`;
    })
    .join("");
  return `${banner()}
    <header class="page-head"><h1>Трафик</h1><p>Визиты не измеряем. Ниже пороги читаемого теста для оптики.</p></header>
    <table class="sheet"><thead><tr><th>Канал</th><th>Порог</th><th>Автотест</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="fine">Пороги без строки прайса — допущение, не тариф. У Яндекс Карт автотест закрыт: срок подписки длиннее горизонта демо.</p>`;
}

function report(): string {
  return `${banner()}
    <header class="page-head"><h1>Недельный отчёт</h1><p>Это план примера, не факт прошедшей недели.</p></header>
    <section class="panel">${renderPlan(sampleForecast(), "test_one_channel")}</section>`;
}

function advisor(): string {
  return `${banner()}
    <header class="page-head"><h1>Разбор</h1><p>Чат здесь не отвечает и новых сумм не считает. Ниже метки того же примера.</p></header>
    <section class="panel stack">${renderForecast(sampleForecast())}</section>`;
}

function competitors(): string {
  const names = channelsFor("optics").map((channel) => `<li>${escapeHtml(channel.name)}</li>`).join("");
  return `${banner()}
    <header class="page-head"><h1>Конкуренты</h1><p>Видимость и чужие ставки не считаем.</p></header>
    <section class="panel"><h2>Каналы, которые рассматриваем для оптики</h2><ul>${names}</ul></section>`;
}

function content(): string {
  return `<header class="page-head"><h1>Контент</h1><p>Тексты объявлений этот экран не готовит.</p></header>
    <section class="panel"><p>${escapeHtml(MEDICAL_AD_WARNING)}</p><p>Для остальных категорий тоже нет генератора текстов. В плане записано другое: фиксировать звонки и их источник.</p></section>`;
}

function profile(): string {
  return `${banner()}
    <header class="page-head"><h1>Профиль</h1><p>Подписки на экране нет. Пример можно заменить своим брифом.</p></header>
    <section class="panel">
      <dl class="facts">
        <div><dt>Точки</dt><dd>Оптика</dd></div>
        <div><dt>Бюджет</dt><dd>${escapeHtml(formatRub(SAMPLE_BRIEF.monthlyBudgetRub))}</dd></div>
        <div><dt>Горизонт</dt><dd>${SAMPLE_BRIEF.horizonWeeks} недель</dd></div>
        <div><dt>2ГИС</dt><dd>Город и группа не заданы</dd></div>
      </dl>
      <a class="btn" href="/demo">Открыть бриф</a>
    </section>`;
}

function pageBody(page: PageId): string {
  switch (page) {
    case "landing":
      return landing();
    case "demo":
      return `<header class="page-head"><h1>Бриф</h1><p>Своих сумм у экрана нет. Метка остаётся рядом с цифрой.</p></header>${demoForm()}<section id="result" class="stack"></section><section id="plan"></section>`;
    case "dashboard":
      return dashboard();
    case "sales":
      return sales();
    case "leads":
      return leads();
    case "traffic":
      return traffic();
    case "report":
      return report();
    case "advisor":
      return advisor();
    case "competitors":
      return competitors();
    case "content":
      return content();
    case "profile":
      return profile();
  }
}

function sidebar(active: PageId): string {
  const groups = ["Аналитика", "Инструменты", "Настройки"] as const;
  const nav = groups
    .map((group) => {
      const links = APP_ROUTES.filter((route) => route.group === group)
        .map((route) => {
          const current = route.id === active ? " aria-current=\"page\"" : "";
          return `<a href="${route.path}"${current}>${escapeHtml(route.label)}</a>`;
        })
        .join("");
      return `<p class="nav-label">${group}</p>${links}`;
    })
    .join("");
  return `<aside class="sidebar"><a class="brand" href="/">PriSMB</a>${nav}<p class="fine">Считаем звонки.</p></aside>`;
}

export function renderDocument(pathname: string): string {
  const page = pageFromPath(pathname);
  const body = pageBody(page);
  if (page === "landing") {
    return body;
  }
  return `<div class="shell">${sidebar(page)}<main class="content">${body}</main></div>`;
}
