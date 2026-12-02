import { CATEGORY_LABELS, channelByKey, channelsFor, explainForecast, formatRub, MEDICAL_AD_WARNING, planFor, runBrief } from "../../forecast/src/index.ts";
import type { CallRange, ExplanationItem, LocalBrief, LocalForecast, LocalScenario } from "../../forecast/src/index.ts";
import { renderForecast, renderPlan } from "./render.ts";
import { APP_ROUTES, pageFromPath } from "./routes.ts";
import type { PageId } from "./routes.ts";
import { sampleSource } from "./session.ts";
import type { ScreenSource } from "./session.ts";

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
const FACT = tag("факт", "fact");

interface ScreenView {
  source: ScreenSource;
  forecast: LocalForecast;
  scenario: LocalScenario;
  explained: ExplanationItem[];
}

function viewOf(source: ScreenSource): ScreenView {
  const forecast = runBrief(source.brief);
  const scenario =
    forecast.scenarios.find((item) => item.id === source.scenarioId) ??
    forecast.scenarios.find((item) => item.id === "test_one_channel") ??
    forecast.scenarios[0];
  if (!scenario) {
    throw new Error("В прогнозе нет сценария");
  }
  return { source, forecast, scenario, explained: explainForecast(forecast) };
}

function scenarioItems(view: ScreenView): ExplanationItem[] {
  return view.explained.filter((item) => item.scenarioId === view.scenario.id);
}

function banner(source: ScreenSource): string {
  const label = CATEGORY_LABELS[source.brief.category];
  const money = formatRub(source.brief.monthlyBudgetRub);
  if (source.origin === "brief") {
    return `<p class="banner">Ваш бриф: ${escapeHtml(label)}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. <button type="button" id="forget-brief">Вернуть пример</button></p>`;
  }
  return `<p class="banner">Пример: ${escapeHtml(label.toLowerCase())}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. Кабинета и замеров нет. ${EXAMPLE}</p>`;
}

function kpi(title: string, value: string, note: string): string {
  return `<article class="kpi"><p>${escapeHtml(title)}</p><strong>${escapeHtml(value)}</strong><p class="kpi-note">${note}</p></article>`;
}

function brand(): string {
  return `<a class="brand" href="/"><span class="mark" aria-hidden="true">P</span><span>PriSMB</span></a>`;
}

function callBasis(calls: CallRange): string {
  switch (calls.evidence.kind) {
    case "fact":
      return "Диапазон взят из факта, который вы назвали.";
    case "benchmark":
      return "Диапазон опирается на бенчмарк.";
    case "assumption":
      return "Диапазон посчитан из допущения о цене звонка.";
  }
}

function landing(): string {
  const preview = viewOf(sampleSource());
  const { scenario, source } = preview;
  const line = scenario.lines[0];
  const calls = scenario.calls;
  const channel = line?.name ?? scenario.title;
  const budget = formatRub(source.brief.monthlyBudgetRub);
  const spend = formatRub(scenario.spendRub);
  const kept = formatRub(scenario.unspentRub);
  const range = calls ? `${calls.low}–${calls.high}` : "—";
  const category = CATEGORY_LABELS[source.brief.category];
  const weeks = planFor(preview.forecast, scenario.id).weeks.length;
  const followUp = weeks > 1 ? `Недели 2–${weeks}. Записывать звонки и откуда они пришли.` : "";
  const spendBasis = line?.evidence.kind === "benchmark" ? "Сумма проверки взята из прайса." : "Сумма проверки — порог канала.";
  const basis = calls ? `${callBasis(calls)} ${spendBasis}` : spendBasis;
  return `<div class="landing">
    <header class="topbar">
      <div class="landing-nav">
        ${brand()}
        <nav class="nav-links" aria-label="Разделы">
          <a href="#get">Что получите</a>
          <a href="#example">Пример</a>
          <a href="#who">Кому</a>
        </nav>
        <a class="btn" href="/demo"><span class="btn-ico" aria-hidden="true">→</span>Разобрать бюджет</a>
      </div>
    </header>
    <section class="hero">
      <p class="eyebrow"><i></i>Для сети из нескольких точек</p>
      <h1>Следующий бюджет приводит <em>звонки</em></h1>
      <p class="lede">За шесть вопросов PriSMB называет канал, сумму проверки и диапазон звонков. План на недели можно отдать подрядчику. Остаток месяца остаётся у вас.</p>
      <div class="cta-row">
        <a class="btn" href="/demo"><span class="btn-ico" aria-hidden="true">→</span>Разобрать свой бюджет</a>
        <a class="btn btn-ghost" href="/dashboard">Смотреть пример</a>
      </div>
      <div class="stage">
        <div class="rail" aria-hidden="true">
          <div><b>01</b><span>Бриф</span></div>
          <div class="is-on"><b>02</b><span>Решение</span></div>
          <div><b>03</b><span>План</span></div>
        </div>
        <div class="screen-frame">
          <div class="ui-top">
            <span class="ui-kicker">Решение · ${escapeHtml(category.toLowerCase())} · ${source.brief.horizonWeeks} недель</span>
            <span class="tag">пример расчёта</span>
          </div>
          <div class="kpis">
            <article class="kpi"><b>${escapeHtml(budget)}</b><span>бюджет месяца</span></article>
            <article class="kpi"><b>${escapeHtml(spend)}</b><span>проверка · ${escapeHtml(channel)}</span></article>
            <article class="kpi"><b>${escapeHtml(range)}</b><span>звонков за эту сумму</span></article>
          </div>
          <table class="sheet">
            <tbody>
              <tr><td>Канал</td><td>${escapeHtml(channel)}</td></tr>
              <tr><td>На проверку</td><td>${escapeHtml(spend)}</td></tr>
              <tr><td>Звонки</td><td>${escapeHtml(range)}</td></tr>
              <tr class="total"><td>Остаётся у вас</td><td>${escapeHtml(kept)}</td></tr>
            </tbody>
          </table>
          <ul class="check">
            <li><span>Неделя 1</span><span>Запустить «${escapeHtml(channel)}» на ${escapeHtml(spend)}.</span></li>
            ${followUp ? `<li><span>Дальше</span><span>${escapeHtml(followUp)}</span></li>` : ""}
          </ul>
          <p class="note">Пример расчёта. ${escapeHtml(basis)}</p>
        </div>
      </div>
    </section>
    <section class="section" id="get">
      <h2>Что вы забираете с экрана</h2>
      <p class="sub">Один ответ на вопрос, куда отдать бюджет этого месяца. Цифры ниже — тот же пример оптики.</p>
      <div class="loop">
        <article><span class="n">01</span><strong>Канал</strong><p>Одна площадка, которую можно прочитать за срок брифа. В примере это ${escapeHtml(channel)}.</p></article>
        <article><span class="n">02</span><strong>Сумма</strong><p>На проверку уходит порог канала: ${escapeHtml(spend)} из ${escapeHtml(budget)}.</p></article>
        <article><span class="n">03</span><strong>Звонки</strong><p>Диапазон ${escapeHtml(range)}, с которым сверяете факт ближайших недель.</p></article>
        <article><span class="n">04</span><strong>План</strong><p>${weeks} недели действий. Текст копируется и уходит подрядчику.</p></article>
      </div>
    </section>
    <section class="section" id="example">
      <div class="split">
        <div class="copy">
          <div class="idx">01 · Бриф</div>
          <h3>Шесть вопросов, и расчёт уже есть</h3>
          <p>Вы называете точки, бюджет и срок. Расход, число звонков и сумма из кабинета, если они у вас есть, входят как ваши факты.</p>
          <ul>
            <li>Категория, сумма месяца и горизонт</li>
            <li>Город и группа 2ГИС, когда они известны</li>
            <li>Текущий канал, если реклама уже идёт</li>
          </ul>
        </div>
        <div class="panel">
          <div class="ui-top"><span class="ui-kicker">Пример брифа</span><span class="tag">оптика</span></div>
          <table class="sheet">
            <tbody>
              <tr><td>Точки</td><td>${escapeHtml(category)}</td></tr>
              <tr><td>Бюджет</td><td>${escapeHtml(budget)} в месяц</td></tr>
              <tr><td>Срок</td><td>${source.brief.horizonWeeks} недель</td></tr>
              <tr class="total"><td>Решение</td><td>${escapeHtml(channel)}, ${escapeHtml(spend)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="split reverse">
        <div class="panel">
          <div class="ui-top"><span class="ui-kicker">План для подрядчика</span><span class="tag">${escapeHtml(range)} звонков</span></div>
          <ul class="check">
            <li><span>Неделя 1</span><span>Запустить «${escapeHtml(channel)}» на ${escapeHtml(spend)}.</span></li>
            <li><span>Недели 2–${weeks}</span><span>Записывать звонки и источник.</span></li>
            <li><span>Остаток</span><span>${escapeHtml(kept)} на счёте.</span></li>
          </ul>
        </div>
        <div class="copy">
          <div class="idx">02 · План</div>
          <h3>Подрядчик видит действие, сумму и диапазон</h3>
          <p>План повторяет решение экрана: какой канал открыть, на какую сумму и какой диапазон звонков уже посчитан. Когда бюджет ниже порога или срок короче четырёх недель, ответом становится весь бюджет у вас.</p>
        </div>
      </div>
    </section>
    <section class="section" id="who">
      <h2>Кому этот ответ нужен</h2>
      <p class="sub">Собственнику оптики, клиники, автосервиса или фитнеса, который решает судьбу бюджета месяца.</p>
      <div class="who">
        <article class="card">
          <h3>Подходит, если</h3>
          <ul>
            <li>Несколько точек и один человек подписывает рекламу</li>
            <li>Бюджет жалко размазывать по всем площадкам сразу</li>
            <li>Нужен текст, который можно отдать подрядчику на недели вперёд</li>
            <li>Хочется видеть, сколько звонков может дать выбранная сумма</li>
          </ul>
        </article>
        <article class="card">
          <h3>Для расчёта достаточно</h3>
          <ul>
            <li>Категории точек, суммы месяца и срока</li>
            <li>Города и ценовой группы 2ГИС, если знаете их</li>
            <li>Текущего расхода и звонков, если уже считали</li>
            <li>Суммы из кабинета Яндекс Бизнеса, если она перед вами</li>
          </ul>
        </article>
      </div>
    </section>
    <footer class="footer"><strong>PriSMB</strong><p>Канал, сумма проверки, диапазон звонков и план на недели.</p></footer>
  </div>`;
}

function selected(current: string, value: string): string {
  return current === value ? " selected" : "";
}

function demoForm(brief: LocalBrief): string {
  const fact = brief.currentChannels?.[0];
  const channelOption = fact
    ? `<option value="${escapeHtml(fact.channel)}" selected>${escapeHtml(channelByKey(fact.channel).name)}</option>`
    : "";
  return `<form id="brief" class="panel">
    <label>Точки<select name="category"><option value="optics"${selected(brief.category, "optics")}>Оптика</option><option value="clinic"${selected(brief.category, "clinic")}>Клиника</option><option value="autoservice"${selected(brief.category, "autoservice")}>Автосервис</option><option value="fitness"${selected(brief.category, "fitness")}>Фитнес</option></select></label>
    <label>Бюджет в месяц, ₽<input name="monthlyBudgetRub" type="number" min="0" step="1" value="${brief.monthlyBudgetRub}" required /></label>
    <label>Горизонт, недели<input name="horizonWeeks" type="number" min="1" step="1" value="${brief.horizonWeeks}" required /></label>
    <label>2ГИС, Москва, группа<select name="priceGroup"><option value=""${selected(String(brief.twogis?.priceGroup ?? ""), "")}>Не знаю</option><option value="1"${selected(String(brief.twogis?.priceGroup ?? ""), "1")}>1</option><option value="2"${selected(String(brief.twogis?.priceGroup ?? ""), "2")}>2</option><option value="3"${selected(String(brief.twogis?.priceGroup ?? ""), "3")}>3</option><option value="4"${selected(String(brief.twogis?.priceGroup ?? ""), "4")}>4</option><option value="5"${selected(String(brief.twogis?.priceGroup ?? ""), "5")}>5</option></select></label>
    <fieldset><legend>Уже тратите</legend>
      <label>Канал<select name="currentChannel"><option value="">Нет</option>${channelOption}</select></label>
      <label>Расход в месяц, ₽<input name="currentSpendRub" type="number" min="0" step="1" value="${fact?.monthlySpendRub ?? ""}" /></label>
      <label>Звонки в месяц, если считали<input name="currentCalls" type="number" min="0" step="1" value="${fact?.callsPerMonth ?? ""}" /></label>
    </fieldset>
    <fieldset><legend>Кабинет Яндекс Бизнеса</legend>
      <label>Сумма за весь срок, ₽<input name="cabinetPriceRub" type="number" min="1" step="1" value="${brief.mapsCabinet?.priceRub ?? ""}" /></label>
      <label>Срок, дни<select name="cabinetTermDays"><option value=""${selected(String(brief.mapsCabinet?.termDays ?? ""), "")}>Не показывал</option><option value="90"${selected(String(brief.mapsCabinet?.termDays ?? ""), "90")}>90</option><option value="180"${selected(String(brief.mapsCabinet?.termDays ?? ""), "180")}>180</option><option value="360"${selected(String(brief.mapsCabinet?.termDays ?? ""), "360")}>360</option></select></label>
    </fieldset>
    <button class="btn" type="submit">Посчитать</button>
    <p id="error" role="alert"></p>
  </form>`;
}

function dashboard(view: ScreenView): string {
  const items = scenarioItems(view);
  const spend = items.find((item) => item.text.startsWith("Расход")) ?? items[0];
  const calls = items.find((item) => item.text.includes("звонк") || item.text.startsWith("Звонки"));
  if (!spend) {
    throw new Error("У сценария нет разбора");
  }
  const budgetNote = view.source.origin === "brief" ? FACT : EXAMPLE;
  const title = view.source.origin === "brief" ? CATEGORY_LABELS[view.source.brief.category] : "Пример оптики";
  const warnings = view.scenario.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
  return `${banner(view.source)}
    <header class="page-head"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(view.scenario.title)}. Это не отчёт кабинета.</p></header>
    <section class="kpis">
      ${kpi("Бюджет", formatRub(view.source.brief.monthlyBudgetRub), budgetNote)}
      ${kpi("Расход", formatRub(view.scenario.spendRub), tag(spend.label, spend.tag.kind))}
      ${kpi("Звонки", calls?.text ?? "Звонки не считаем.", calls ? tag(calls.label, calls.tag.kind) : tag("правило, не замер", "rule"))}
      ${kpi("Не раздаём", formatRub(view.scenario.unspentRub), tag(spend.label, spend.tag.kind))}
    </section>
    <div class="split">
      <section class="panel">${renderPlan(view.forecast, view.scenario.id)}</section>
      <section class="panel"><h2>Предупреждения</h2><ul class="warnings">${warnings}</ul></section>
    </div>`;
}

function sales(view: ScreenView): string {
  const spend = scenarioItems(view)[0];
  const note = spend ? tag(spend.label, spend.tag.kind) : EXAMPLE;
  return `${banner(view.source)}
    <header class="page-head"><h1>Продажи</h1><p>Заказов и выручки в демо нет. Рядом с выбранным сценарием виден потолок потерь.</p></header>
    <section class="kpis">
      ${kpi("Потолок потерь", formatRub(view.scenario.lossCeilingRub), note)}
      ${kpi("Не раздаём", formatRub(view.scenario.unspentRub), note)}
    </section>`;
}

function leads(view: ScreenView): string {
  const calls = scenarioItems(view).find((item) => item.text.includes("звонк") || item.text.startsWith("Звонки"));
  return `${banner(view.source)}
    <header class="page-head"><h1>Лиды</h1><p>Отдельной воронки нет. В демо лид — это звонок, и только если его посчитали.</p></header>
    <article class="panel"><p>${escapeHtml(calls?.text ?? "Звонки не считаем.")} ${calls ? tag(calls.label, calls.tag.kind) : tag("правило, не замер", "rule")}</p></article>`;
}

function traffic(view: ScreenView): string {
  const label = CATEGORY_LABELS[view.source.brief.category];
  const rows = channelsFor(view.source.brief.category)
    .map((channel) => {
      const blocked = channel.citations.some((citation) => citation.blocksTest);
      return `<tr><td>${escapeHtml(channel.name)}</td><td>${escapeHtml(formatRub(channel.minimumReadableSpendRub))}</td><td>${blocked ? "закрыт" : "можно проверить"}</td></tr>`;
    })
    .join("");
  return `${banner(view.source)}
    <header class="page-head"><h1>Трафик</h1><p>Визиты не измеряем. Ниже пороги читаемого теста для категории «${escapeHtml(label)}».</p></header>
    <table class="sheet"><thead><tr><th>Канал</th><th>Порог</th><th>Автотест</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="fine">Пороги без строки прайса — допущение, не тариф. У Яндекс Карт автотест закрыт: срок подписки длиннее горизонта демо.</p>`;
}

function report(view: ScreenView): string {
  const whose = view.source.origin === "brief" ? "выбранного сценария" : "примера";
  return `${banner(view.source)}
    <header class="page-head"><h1>Недельный отчёт</h1><p>Это план ${whose}, не факт прошедшей недели.</p></header>
    <section class="panel">${renderPlan(view.forecast, view.scenario.id)}</section>`;
}

function advisor(view: ScreenView): string {
  return `${banner(view.source)}
    <header class="page-head"><h1>Разбор</h1><p>Чат здесь не отвечает и новых сумм не считает.</p></header>
    <section class="panel stack">${renderForecast(view.forecast)}</section>`;
}

function competitors(view: ScreenView): string {
  const label = CATEGORY_LABELS[view.source.brief.category];
  const names = channelsFor(view.source.brief.category).map((channel) => `<li>${escapeHtml(channel.name)}</li>`).join("");
  return `${banner(view.source)}
    <header class="page-head"><h1>Конкуренты</h1><p>Видимость и чужие ставки не считаем.</p></header>
    <section class="panel"><h2>Каналы, которые рассматриваем для категории «${escapeHtml(label)}»</h2><ul>${names}</ul></section>`;
}

function content(): string {
  return `<header class="page-head"><h1>Контент</h1><p>Тексты объявлений этот экран не готовит.</p></header>
    <section class="panel"><p>${escapeHtml(MEDICAL_AD_WARNING)}</p><p>Для остальных категорий тоже нет генератора текстов. В плане записано другое: фиксировать звонки и их источник.</p></section>`;
}

function profile(view: ScreenView): string {
  const brief = view.source.brief;
  const place = brief.twogis ? `Москва, группа ${brief.twogis.priceGroup}` : "Город и группа не заданы";
  return `${banner(view.source)}
    <header class="page-head"><h1>Профиль</h1><p>Подписки на экране нет.</p></header>
    <section class="panel">
      <dl class="facts">
        <div><dt>Точки</dt><dd>${escapeHtml(CATEGORY_LABELS[brief.category])}</dd></div>
        <div><dt>Бюджет</dt><dd>${escapeHtml(formatRub(brief.monthlyBudgetRub))}</dd></div>
        <div><dt>Горизонт</dt><dd>${brief.horizonWeeks} недель</dd></div>
        <div><dt>2ГИС</dt><dd>${escapeHtml(place)}</dd></div>
      </dl>
      <a class="btn" href="/demo">Открыть бриф</a>
    </section>`;
}

function pageBody(page: PageId, source: ScreenSource): string {
  const view = page === "landing" || page === "content" ? null : viewOf(source);
  switch (page) {
    case "landing":
      return landing();
    case "demo":
      return `<header class="page-head"><h1>Бриф</h1><p>Своих сумм у экрана нет. Метка остаётся рядом с цифрой.</p></header>${demoForm(source.brief)}<section id="result" class="stack"></section><section id="plan"></section>`;
    case "dashboard":
      return dashboard(view as ScreenView);
    case "sales":
      return sales(view as ScreenView);
    case "leads":
      return leads(view as ScreenView);
    case "traffic":
      return traffic(view as ScreenView);
    case "report":
      return report(view as ScreenView);
    case "advisor":
      return advisor(view as ScreenView);
    case "competitors":
      return competitors(view as ScreenView);
    case "content":
      return content();
    case "profile":
      return profile(view as ScreenView);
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
  return `<aside class="sidebar">${brand()}${nav}<p class="fine">Считаем звонки.</p></aside>`;
}

export function renderDocument(pathname: string, source: ScreenSource = sampleSource()): string {
  const page = pageFromPath(pathname);
  const body = pageBody(page, source);
  if (page === "landing") {
    return body;
  }
  return `<div class="shell">${sidebar(page)}<main class="content">${body}</main></div>`;
}
