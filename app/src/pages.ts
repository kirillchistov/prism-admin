import { CATEGORY_LABELS, channelByKey, channelsFor, explainForecast, formatRub, MEDICAL_AD_WARNING, planFor, runBrief, SOURCES, weekRecords } from "../../forecast/src/index.ts";
import type { CallRange, ExplanationItem, LocalBrief, LocalForecast, LocalScenario } from "../../forecast/src/index.ts";
import { renderForecast, renderMeasure, renderPlan } from "./render.ts";
import { APP_ROUTES, appHref, pageFromPath } from "./routes.ts";
import { skillsByStatus } from "./skills.ts";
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
  const forget = `<button type="button" id="forget-brief">Вернуть пример</button>`;
  if (source.origin === "brief") {
    return `<p class="banner">Ваш бриф: ${escapeHtml(label)}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. ${forget}</p>`;
  }
  const reset = source.scenarioId !== "test_one_channel" || weekRecords(source.brief).length > 0 || source.exportText ? ` ${forget}` : "";
  const note = weekRecords(source.brief).length > 0 ? "Запись за неделю лежит в брифе." : source.exportText ? "Выгрузка лежит рядом с брифом." : "Кабинета и замеров нет.";
  return `<p class="banner">Пример: ${escapeHtml(label.toLowerCase())}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. ${note} ${EXAMPLE}${reset}</p>`;
}

function brand(): string {
  return `<a class="brand" href="${appHref("/")}"><span class="mark" aria-hidden="true">P</span><span>PriSMB</span></a>`;
}

export function renderPass(page: "dashboard" | "advisor" | "report" | "demo", source: ScreenSource): string {
  const steps = [
    { page: "dashboard", label: source.origin === "brief" ? "Ваш бриф" : "Пример", href: appHref("/dashboard") },
    { page: "advisor", label: "Сценарий", href: appHref("/advisor") },
    { page: "report", label: "План", href: `${appHref("/report")}#plan` },
    { page: "report", label: "Лист", href: `${appHref("/report")}#sheet` },
  ] as const;
  const items = steps
    .map((step) => {
      const current = step.page === page ? ` aria-current="step"` : "";
      return `<li><a href="${step.href}"${current}>${escapeHtml(step.label)}</a></li>`;
    })
    .join("");
  return `<nav class="pass" aria-label="Проход"><ol>${items}</ol></nav>`;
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
  const followUp = weeks > 1 ? `Недели 2–${weeks}. Записывать звонки и источники.` : "";
  const spendBasis = line?.evidence.kind === "benchmark" ? "Сумма проверки взята из прайса." : "Сумма проверки — порог канала.";
  const basis = calls ? `${callBasis(calls)} ${spendBasis}` : spendBasis;
  return `<div class="landing">
    <header class="topbar">
      <div class="landing-nav">
        ${brand()}
        <nav class="nav-links" aria-label="Разделы">
          <a href="#get">Что в результате</a>
          <a href="#example">Пример</a>
          <a href="#who">Кому</a>
        </nav>
        <a class="btn" href="${appHref("/demo")}"><span class="btn-ico" aria-hidden="true">→</span>Разобрать бюджет</a>
      </div>
    </header>
    <section class="hero">
      <p class="eyebrow"><i></i>Для растущего малого бизнеса</p>
      <h1>Бюджет приводит <em>звонки и клиентов</em></h1>
      <p class="lede">За шесть вопросов подбираем канал, тестовый бюджет и диапазон звонков. План на неделю можно отдать подрядчику. Контроль звонков - остается вам</p>
      <div class="cta-row">
        <a class="btn" href="${appHref("/demo")}"><span class="btn-ico" aria-hidden="true">→</span>Проверить свой план</a>
        <a class="btn btn-ghost" href="${appHref("/dashboard")}">Смотреть пример</a>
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
        <article><span class="n">04</span><strong>План</strong><p>${weeks} недели действий. Текст можно скопировать подрядчику.</p></article>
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

function spendTitle(view: ScreenView): string {
  switch (view.scenario.id) {
    case "test_one_channel":
      return "На проверку";
    case "maps_cabinet":
      return "Кабинет";
    case "hold":
      return "Текущий расход";
    case "do_not_spend":
      return "Расход";
  }
}

function callFigure(view: ScreenView): string {
  const calls = view.scenario.calls;
  if (!calls) {
    return "без диапазона";
  }
  return calls.low === calls.high ? String(calls.low) : `${calls.low}–${calls.high}`;
}

function callTag(view: ScreenView): string {
  const item = scenarioItems(view).find((entry) => entry.text.includes("звонк") || entry.text.startsWith("Звонки"));
  return item ? tag(item.label, item.tag.kind) : tag("правило, не замер", "rule");
}

function spendItem(view: ScreenView): ExplanationItem {
  const item = scenarioItems(view).find((entry) => entry.text.startsWith("Расход")) ?? scenarioItems(view)[0];
  if (!item) {
    throw new Error("У сценария нет разбора");
  }
  return item;
}

function decisionRows(view: ScreenView): string {
  if (view.scenario.lines.length === 0) {
    return "";
  }
  const rows = view.scenario.lines
    .map((line) => {
      const calls = line.calls?.label ?? "Звонки по строке не считаются.";
      return `<tr class="is-chosen"><td>${escapeHtml(line.name)}</td><td>${escapeHtml(formatRub(line.spendRub))}</td><td>${escapeHtml(calls)}</td></tr>`;
    })
    .join("");
  return `<table class="sheet"><thead><tr><th>Канал сценария</th><th>Сумма</th><th>Звонки</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function channelRole(view: ScreenView, channelKey: string, blocked: boolean): string {
  const chosen = view.scenario.lines.some((line) => line.channel === channelKey);
  if (!chosen) {
    return blocked ? "закрыт" : "можно проверить";
  }
  switch (view.scenario.id) {
    case "hold":
      return "текущий расход";
    case "maps_cabinet":
      return "сумма кабинета";
    default:
      return "проверка";
  }
}

function hintButton(id: string): string {
  return `<button type="button" class="hint" aria-expanded="false" aria-controls="${id}" aria-label="Пояснение"><span aria-hidden="true">i</span></button>`;
}

function hintBody(id: string, html: string): string {
  return `<p id="${id}" class="hint-body" hidden>${html}</p>`;
}

function screenHead(title: string, subtitleHtml: string, hintId?: string, hintHtml?: string): string {
  const hint = hintId && hintHtml ? hintButton(hintId) : "";
  const body = hintId && hintHtml ? hintBody(hintId, hintHtml) : "";
  return `<header class="page-head"><div class="block-head"><div><h1>${escapeHtml(title)}</h1><p class="subhead">${subtitleHtml}</p></div>${hint}</div>${body}</header>`;
}

function dashCard(id: string, title: string, value: string, subtitle: string, detail: string): string {
  return `<article class="kpi"><div class="kpi-top"><p class="kpi-title">${escapeHtml(title)}</p>${hintButton(id)}</div><strong>${escapeHtml(value)}</strong><p class="subhead">${escapeHtml(subtitle)}</p>${hintBody(id, detail)}</article>`;
}

function spendCaption(view: ScreenView): string {
  switch (view.scenario.id) {
    case "test_one_channel":
      return "порог одного канала";
    case "maps_cabinet":
      return "сумма за весь срок кабинета";
    case "hold":
      return "расход, который уже идёт";
    case "do_not_spend":
      return "сценарий без новой площадки";
  }
}

function dashboard(view: ScreenView): string {
  const spend = spendItem(view);
  const calls = scenarioItems(view).find((entry) => entry.text.includes("звонк") || entry.text.startsWith("Звонки"));
  const budgetMark = view.source.origin === "brief" ? FACT : EXAMPLE;
  const title = view.source.origin === "brief" ? CATEGORY_LABELS[view.source.brief.category] : "Пример оптики";
  const warnings = view.scenario.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
  const channelDetail = view.scenario.lines.length
    ? view.scenario.lines
        .map((line) => `${escapeHtml(line.name)}: ${escapeHtml(formatRub(line.spendRub))}. ${escapeHtml(line.calls?.label ?? "Звонки по строке не считаются.")}`)
        .join("<br>")
    : escapeHtml(view.scenario.summary);
  const callDetail = calls
    ? `${tag(calls.label, calls.tag.kind)} ${escapeHtml(calls.text)}`
    : `${tag("правило, не замер", "rule")} Звонки по этому сценарию не считаются.`;
  return `<div class="screen">${banner(view.source)}
    ${renderPass("dashboard", view.source)}
    <header class="page-head"><div class="block-head"><div><h1>${escapeHtml(title)}</h1><p class="subhead">Сценарий «${escapeHtml(view.scenario.title)}»: бюджет месяца, сумма и звонки.</p></div>${hintButton("hint-scenario")}</div>${hintBody("hint-scenario", escapeHtml(view.scenario.summary))}</header>
    <section class="kpis">
      ${dashCard("hint-budget", "Бюджет", formatRub(view.source.brief.monthlyBudgetRub), view.source.origin === "brief" ? "как вы назвали в брифе" : "как в примере", `${budgetMark} Месячный потолок. В проверку уходит только сумма сценария.`)}
      ${dashCard("hint-spend", spendTitle(view), formatRub(view.scenario.spendRub), spendCaption(view), `${tag(spend.label, spend.tag.kind)} ${escapeHtml(spend.text)}`)}
      ${dashCard("hint-calls", "Звонки", callFigure(view), view.scenario.calls ? "диапазон на сумму сценария" : "у сценария нет диапазона звонков", callDetail)}
      ${dashCard("hint-keep", "Остаётся", formatRub(view.scenario.unspentRub), "остаток месяца после суммы сценария", `${tag(spend.label, spend.tag.kind)} Эта сумма в другие каналы не раскладывается.`)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Канал</h2><p class="subhead">${view.scenario.lines.length ? "Площадка, которую открывает сценарий, и звонки по ней." : "У сценария нет строки канала."}</p></div>${hintButton("hint-channel")}</div>${hintBody("hint-channel", channelDetail)}${decisionRows(view)}</section>
    <div class="split">
      <section class="block"><div class="block-head"><div><h2>План</h2><p class="subhead">Недели, которые можно отдать подрядчику.</p></div>${hintButton("hint-plan")}</div>${hintBody("hint-plan", "Текст совпадает со списком недель. Диапазон звонков остаётся в карточке выше.")}${renderPlan(view.forecast, view.scenario.id)}</section>
      <section class="block"><div class="block-head"><div><h2>Оговорки</h2><p class="subhead">Условия, при которых цифры сценария читаются так.</p></div></div><ul class="warnings">${warnings}</ul></section>
    </div></div>`;
}

function sales(view: ScreenView): string {
  const spend = spendItem(view);
  const detail = `${tag(spend.label, spend.tag.kind)} Потолок потерь сценария «${escapeHtml(view.scenario.title)}» — ${escapeHtml(formatRub(view.scenario.lossCeilingRub))}. Выручки на этом экране нет.`;
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Продажи", `Сценарий «${escapeHtml(view.scenario.title)}»: сколько поставлено на кон.`, "hint-sales", detail)}
    <section class="kpis">
      ${dashCard("hint-loss", "Потолок потерь", formatRub(view.scenario.lossCeilingRub), "сумма, которую сценарий может потерять", detail)}
      ${dashCard("hint-remain", "Остаётся", formatRub(view.scenario.unspentRub), "остаток месяца после суммы сценария", detail)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Записи</h2><p class="subhead">Расход записи стоит рядом с потолком сценария.</p></div></div>${readingBlock(view, "spend")}</section></div>`;
}

function leads(view: ScreenView): string {
  const calls = view.scenario.calls;
  const text = calls ? calls.label : "Звонки по этому сценарию не считаются.";
  const body = `${callTag(view)} ${escapeHtml(text)}`;
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Лиды", `Лид сценария «${escapeHtml(view.scenario.title)}» — звонок.`, "hint-leads", body)}
    <section class="kpis">
      ${dashCard("hint-lead-calls", "Звонки", callFigure(view), calls ? "диапазон, который сценарий считает лидами" : "у сценария нет диапазона звонков", body)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Записи</h2><p class="subhead">Число звонков стоит рядом с диапазоном сценария.</p></div></div>${readingBlock(view, "calls")}</section></div>`;
}

function traffic(view: ScreenView): string {
  const label = CATEGORY_LABELS[view.source.brief.category];
  const rows = channelsFor(view.source.brief.category)
    .map((channel) => {
      const blocked = channel.citations.some((citation) => citation.blocksTest);
      const role = channelRole(view, channel.key, blocked);
      const mark = role === "можно проверить" || role === "закрыт" ? "" : " class=\"is-chosen\"";
      return `<tr${mark}><td>${escapeHtml(channel.name)}</td><td>${escapeHtml(formatRub(channel.minimumReadableSpendRub))}</td><td>${escapeHtml(role)}</td></tr>`;
    })
    .join("");
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Трафик", `Пороги читаемого теста для категории «${escapeHtml(label)}».`, "hint-traffic", "Порог без строки прайса — допущение о читаемом тесте. У Яндекс Карт автотест закрыт: срок подписки длиннее горизонта демо.")}
    <section class="block"><div class="block-head"><div><h2>Каналы</h2><p class="subhead">Сценарий «${escapeHtml(view.scenario.title)}» отмечает площадку, которую открывает.</p></div></div>
    <table class="sheet"><thead><tr><th>Канал</th><th>Порог</th><th>В сценарии</th></tr></thead><tbody>${rows}</tbody></table></section>
    <section id="export" class="block"><div class="block-head"><div><h2>Выгрузка</h2><p class="subhead">Вставка становится фактом с источником «Яндекс Метрика». Диапазон звонков от неё не меняется.</p></div></div>
      ${view.source.exportText ? `<p class="week-beside">${tag("факт", "fact")} ${escapeHtml(view.source.exportText)} ${tag("источник · Яндекс Метрика", "fact")}</p>` : `<p class="subhead">Выгрузка не вставлена.</p>`}
      <form id="export-paste" class="review-form"><label>Текст или CSV<textarea name="exportText" rows="4"></textarea></label><p id="export-error"></p><button class="btn" type="submit">Записать факт</button></form></section>
    ${cabinetRead(view)}</div>`;
}

function cabinetRead(view: ScreenView): string {
  const fact = view.source.exportText
    ? `<p class="week-beside">${tag("факт", "fact")} ${escapeHtml(view.source.exportText)} ${tag("источник · Яндекс Метрика", "fact")}</p><p class="subhead">Это та же вставка, что в выгрузке.</p>`
    : `<p class="subhead">Вставленного факта пока нет. Он появляется в выгрузке выше.</p>`;
  return `<section id="read" class="block"><div class="block-head"><div><h2>Чтение</h2><p class="subhead">Коннектор «Яндекс Метрика». Режим — только чтение.</p></div></div>
    ${fact}
    <p class="week-beside">${tag("правило, не замер", "rule")} Токен остаётся вне этого экрана. Ставки, публикация и автоответы в этом чтении отсутствуют. Кабинет отсюда не запрашивается.</p></section>`;
}

function weekFactNote(forecast: LocalForecast): string {
  return forecast.weekFacts
    .map((fact) => `<p class="week-fact">${tag("факт", "fact")} ${escapeHtml(fact.text)}</p>`)
    .join("");
}

function readingBlock(view: ScreenView, part: "spend" | "calls"): string {
  const rows = view.forecast.weekFacts.flatMap((fact, index) => {
    const reading = view.scenario.weekReadings[index];
    if (!reading) {
      return [];
    }
    if (part === "spend" && reading.spendRub === undefined) {
      return [];
    }
    if (part === "calls" && reading.calls === undefined) {
      return [];
    }
    return [
      `<p class="week-beside">${tag("факт", "fact")} ${escapeHtml(fact.text)}</p><p class="week-beside">${tag("правило, не замер", "rule")} ${escapeHtml(reading.text)}</p>`,
    ];
  });
  if (rows.length === 0) {
    const empty = part === "spend" ? "Расход за неделю не записан." : "Число звонков за неделю не записано.";
    return `<p class="subhead">${empty}</p>`;
  }
  return rows.join("");
}

function weekForm(view: ScreenView): string {
  const asksSpend = view.scenario.id === "test_one_channel" || view.scenario.id === "hold";
  const lines = view.scenario.lines;
  const channel =
    asksSpend && lines.length === 1
      ? `<input type="hidden" name="weekChannel" value="${escapeHtml(lines[0]?.channel ?? "")}" />`
      : asksSpend
        ? `<label>Площадка<select name="weekChannel">${lines
            .map((line) => `<option value="${escapeHtml(line.channel)}">${escapeHtml(line.name)}</option>`)
            .join("")}</select></label>`
        : "";
  const spend = asksSpend
    ? `<label>Расход за неделю, ₽<input name="weekSpendRub" type="number" min="0" step="1" /></label>`
    : "";
  const weeks = planFor(view.forecast, view.scenario.id).weeks
    .map((week) => `<option value="${week.week}">${week.week}</option>`)
    .join("");
  const named = `<label>Неделя плана<select name="planWeek"><option value="">Не названа</option>${weeks}</select></label>`;
  return `<form id="week-count" class="week-form">${named}${channel}${spend}<label>Звонки за неделю<input name="weekCalls" type="number" min="0" step="1" /></label><button class="btn" type="submit">Записать в бриф</button><p id="week-error" role="alert"></p></form>`;
}

function report(view: ScreenView): string {
  return `<div class="screen">${banner(view.source)}
    ${renderPass("report", view.source)}
    ${screenHead("Недельный отчёт", `Действия вперёд по сценарию «${escapeHtml(view.scenario.title)}».`, "hint-report", escapeHtml(view.scenario.summary))}
    <section id="plan" class="block"><div class="block-head"><div><h2>План</h2><p class="subhead">Недели, которые можно отдать подрядчику.</p></div></div>${renderPlan(view.forecast, view.scenario.id)}</section>
    <section id="sheet" class="block">${renderMeasure(view.forecast, view.scenario.id)}${weekForm(view)}</section></div>`;
}

function advisor(view: ScreenView): string {
  return `<div class="screen">${banner(view.source)}
    ${renderPass("advisor", view.source)}
    ${screenHead("Разбор", `Сценарии брифа с меткой у каждой цифры. Сейчас <strong id="current-scenario">${escapeHtml(view.scenario.title)}</strong>.`, "hint-advisor", "«Показать на экранах» оставляет выбранный сценарий на дашборде, в отчёте и в остальных разделах.")}
    <section id="explain" class="stack"><div class="block-head"><div><h2>Объяснение</h2><p class="subhead">Фразы ядра для выбранного сценария. Новой суммы здесь нет.</p></div></div>${renderForecast(view.forecast, view.scenario.id)}</section>
    <section id="plan" class="block"><div class="block-head"><div><h2>План</h2><p class="subhead">Недели выбранного сценария.</p></div></div>${renderPlan(view.forecast, view.scenario.id)}</section></div>`;
}

function cardChecklist(view: ScreenView): string {
  const place = view.source.brief.twogis
    ? "Москва и группа уже названы. Сумма проверки остаётся на разборе."
    : "Город и группа не заданы. Новая строка прайса здесь не появляется.";
  const fields = (items: readonly string[]) => items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  return `<section id="card" class="block"><div class="block-head"><div><h2>Карточка</h2><p class="subhead">Поля карточки. Сумму проверки этот список не задаёт.</p></div></div>
    <h3>Яндекс Бизнес</h3>
    <ul>${fields(["Категория", "Адрес", "Часы", "Фото", "Услуги"])}</ul>
    <p class="subhead">Источник «${escapeHtml(SOURCES.yandexBusinessSubscription.title)}». Срок подписки, если она названа, остаётся 90, 180 или 360 дней. Цену звонка эта карточка не задаёт.</p>
    <h3>2ГИС</h3>
    <ul>${fields(["Рубрика", "Адрес", "Часы", "Фото", "Услуги точки"])}</ul>
    <p class="subhead">Источник «${escapeHtml(SOURCES.twogisPriceList.title)}». ${escapeHtml(place)} Другие города и пакеты сюда не копируются.</p></section>`;
}

function reviewForm(view: ScreenView): string {
  const avito = view.source.brief.category === "autoservice" ? `<option value="avito">Авито</option>` : "";
  return `<section id="review" class="block"><div class="block-head"><div><h2>Ответ на отзыв</h2><p class="subhead">Поле ответа пустое. Целевой оценки на экране нет.</p></div></div>
    <form class="review-form">
      <label>Площадка<select name="reviewPlace"><option value="yandex">Яндекс</option><option value="twogis">2ГИС</option>${avito}</select></label>
      <label>Текст отзыва<textarea name="reviewText" rows="3"></textarea></label>
      <label>Ответ<textarea name="reviewReply" rows="3"></textarea></label>
    </form>
    <p class="subhead">Ответ остаётся в этом поле. В бриф и в диапазон звонков он не входит.</p></section>`;
}

function competitors(view: ScreenView): string {
  const label = CATEGORY_LABELS[view.source.brief.category];
  const names = channelsFor(view.source.brief.category)
    .map((channel) => {
      const chosen = view.scenario.lines.some((line) => line.channel === channel.key);
      const mark = chosen ? " · проверка" : "";
      return `<li>${escapeHtml(channel.name)}${escapeHtml(mark)}</li>`;
    })
    .join("");
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Конкуренты", `Каналы категории «${escapeHtml(label)}».`, "hint-rivals", `Сценарий «${escapeHtml(view.scenario.title)}» отмечает свою проверку. Чужих ставок и видимости на экране нет.`)}
    <section class="block"><div class="block-head"><div><h2>Площадки</h2><p class="subhead">Отметка «проверка» — канал, который сценарий открывает.</p></div></div><ul>${names}</ul></section>
    ${cardChecklist(view)}
    ${reviewForm(view)}</div>`;
}

function skillList(status: "ready" | "next"): string {
  return skillsByStatus(status)
    .map((skill) => {
      const links =
        skill.links.length === 0
          ? ""
          : `<p class="skill-links">${skill.links
              .map((link) => `<a href="${appHref(link.path)}${link.hash ? `#${link.hash}` : ""}">${escapeHtml(link.label)}</a>`)
              .join("")}</p>`;
      return `<li data-skill="${escapeHtml(skill.id)}" data-status="${skill.status}"><p><strong>${escapeHtml(skill.title)}</strong></p><p class="subhead">${escapeHtml(skill.note)}</p>${links}</li>`;
    })
    .join("");
}

function skills(view: ScreenView): string {
  const next = skillList("next");
  const later = next
    ? `<section class="block"><div class="block-head"><div><h2>Дальше</h2><p class="subhead">Имена следующей волны.</p></div></div><ul class="skill-list">${next}</ul></section>`
    : "";
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Навыки", "Готовые навыки открывают уже посчитанный сценарий.", "hint-skills", "Каталог стоит на том же брифе. Седьмой вопрос не добавляется. Новой суммы и нового диапазона здесь нет.")}
    <section class="block"><div class="block-head"><div><h2>Сейчас</h2><p class="subhead">Эти записи открывают экран, где сценарий уже посчитан.</p></div></div><ul class="skill-list">${skillList("ready")}</ul></section>
    ${later}</div>`;
}

function content(view: ScreenView): string {
  return `<div class="screen">
    ${screenHead("Контент", `Сценарий «${escapeHtml(view.scenario.title)}» фиксирует звонки и их источник.`, "hint-content", "Для остальных категорий тоже нет генератора текстов. В недельном плане записано, что считать: звонки и источник.")}
    <section class="block"><div class="block-head"><div><h2>Объявления</h2><p class="subhead">Тексты объявлений этот экран не готовит.</p></div></div><p>${escapeHtml(MEDICAL_AD_WARNING)}</p></section>
    <section id="marking" class="block"><div class="block-head"><div><h2>Маркировка</h2><p class="subhead">Рекламное размещение маркируется. Поля собственник берёт из кабинета и ОРД.</p></div></div>
      <ul><li>Пометка «реклама»</li><li>Токен erid</li></ul>
      ${view.source.brief.category === "clinic" ? `<p>${escapeHtml(MEDICAL_AD_WARNING)}</p>` : ""}</section></div>`;
}

function profileRecords(view: ScreenView): string {
  if (view.forecast.weekFacts.length === 0) {
    return "не записана";
  }
  return view.forecast.weekFacts
    .map((fact, index) => {
      const reading = view.scenario.weekReadings[index];
      const rule = reading ? `<br>${tag("правило, не замер", "rule")} ${escapeHtml(reading.text)}` : "";
      return `${escapeHtml(fact.text)}${rule}`;
    })
    .join("<br>");
}

function profile(view: ScreenView): string {
  const brief = view.source.brief;
  const place = brief.twogis ? `Москва, группа ${brief.twogis.priceGroup}` : "Город и группа не заданы";
  const calls = view.scenario.calls?.label ?? "по сценарию не считаются";
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Профиль", "Бриф, из которого собраны экраны.", "hint-profile", `Сценарий «${escapeHtml(view.scenario.title)}». ${escapeHtml(calls)}`)}
    <section class="block">
      <dl class="facts">
        <div><dt>Точки</dt><dd>${escapeHtml(CATEGORY_LABELS[brief.category])}</dd></div>
        <div><dt>Бюджет</dt><dd>${escapeHtml(formatRub(brief.monthlyBudgetRub))}</dd></div>
        <div><dt>Горизонт</dt><dd>${brief.horizonWeeks} недель</dd></div>
        <div><dt>2ГИС</dt><dd>${escapeHtml(place)}</dd></div>
        <div><dt>Сценарий</dt><dd>${escapeHtml(view.scenario.title)}</dd></div>
        <div><dt>Сумма сценария</dt><dd>${escapeHtml(formatRub(view.scenario.spendRub))}</dd></div>
        <div><dt>Звонки</dt><dd>${escapeHtml(calls)}</dd></div>
        <div><dt>Запись за неделю</dt><dd>${profileRecords(view)}</dd></div>
      </dl>
      <a class="btn" href="${appHref("/demo")}">Открыть бриф</a>
    </section></div>`;
}

function pageBody(page: PageId, source: ScreenSource): string {
  const view = page === "landing" ? null : viewOf(source);
  switch (page) {
    case "landing":
      return landing();
    case "demo":
      return `<div class="screen">${renderPass("demo", source)}${screenHead("Бриф", "Шесть ответов становятся сценариями.", "hint-brief", "Метка остаётся рядом с цифрой. План берётся из выбранного сценария.")}${weekFactNote((view as ScreenView).forecast)}${demoForm(source.brief)}<section id="result" class="stack"></section><section id="plan" class="block"></section><section id="sheet" class="block"></section></div>`;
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
      return content(view as ScreenView);
    case "skills":
      return skills(view as ScreenView);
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
          return `<a href="${appHref(route.path)}"${current}>${escapeHtml(route.label)}</a>`;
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
