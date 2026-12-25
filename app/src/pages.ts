import { CALL_SOURCE_LABELS, CALL_SOURCES, CATEGORY_LABELS, channelByKey, channelsFor, explainForecast, formatRub, MEDICAL_AD_WARNING, planFor, runBrief, SOURCES, weekRecords } from "../../forecast/src/index.ts";
import type { CallRange, ExplanationItem, LocalBrief, LocalForecast, LocalScenario } from "../../forecast/src/index.ts";
import { renderForecast, renderMeasure, renderPlan } from "./render.ts";
import { planPlainText } from "./plan-text.ts";
import { CORRIDOR_STEPS, launchLine, moveByScenario, neighborCardNote, neighborPlaces, ownerMoves, ownerRecordSteps, ownerSelfSteps, pictureLabel, readAddress, whyLine } from "./corridor.ts";
import { APP_ROUTES, appHref, isCorridorPage, isDealPage, isOwnerPage, isShopPage, pageFromPath } from "./routes.ts";
import { renderDealPage, renderShopPage } from "./segment-pages.ts";
import { sampleDealSource, sampleMarketSource } from "./segment-session.ts";
import type { DealSource, MarketSource } from "./segment-session.ts";
import { skillLinks, skillsByStatus, skillsFromSearch } from "./skills.ts";
import type { SkillsFrom } from "./skills.ts";
import type { PageId } from "./routes.ts";
import type { NeighborCard, PictureAnswer } from "./session.ts";
import { DEMO_CLIENTS, demoClient } from "./demos.ts";
import type { DemoClient } from "./demos.ts";
import { briefExports, sampleSource } from "./session.ts";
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

const EXAMPLE = tag("Пример", "example");
const FACT = tag("Факт", "fact");
const RULE = tag("Правило", "rule");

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
  const pasted = briefExports(source).length > 0;
  const reset = source.scenarioId !== "test_one_channel" || weekRecords(source.brief).length > 0 || pasted ? ` ${forget}` : "";
  if (source.brief.category === "optics" && source.brief.monthlyBudgetRub === 100_000 && source.brief.horizonWeeks === 8) {
    const extra =
      weekRecords(source.brief).length > 0 ? " Есть запись за неделю." : pasted ? " Есть сохранённая выгрузка." : "";
    return `<p class="banner">Бриф: Салон оптики, бюджет до 100 000 ₽ в месяц, план на 8 недель. Цель - целевые лиды (звонки), CPL до 1 500 ₽. Интеграции сквозной аналитики пока нет.${extra} ${EXAMPLE}${reset}</p>`;
  }
  const note = weekRecords(source.brief).length > 0 ? "Есть запись за неделю." : pasted ? "Есть сохранённая выгрузка." : "Своих цифр пока нет.";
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
    { page: "report", label: "Чеклист", href: `${appHref("/report")}#sheet` },
  ] as const;
  const items = steps
    .map((step) => {
      const current = step.page === page ? ` aria-current="step"` : "";
      return `<li><a href="${step.href}"${current}>${escapeHtml(step.label)}</a></li>`;
    })
    .join("");
  return `<nav class="pass" aria-label="Шаги"><ol>${items}</ol></nav>`;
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
        <a class="btn" href="${appHref("/start")}"><span class="btn-ico" aria-hidden="true">→</span>Разобрать бюджет</a>
      </div>
    </header>
    <section class="hero">
      <p class="eyebrow"><i></i>Для растущего малого бизнеса</p>
      <h1>Бюджет приводит <em>звонки и клиентов</em></h1>
      <p class="lede">За шесть вопросов подбираем канал, тестовый бюджет и диапазон звонков. План на неделю можно отдать подрядчику. Контроль звонков - остается вам</p>
      <div class="cta-row">
        <a class="btn" href="${appHref("/start")}"><span class="btn-ico" aria-hidden="true">→</span>Проверить свой план</a>
        <a class="btn btn-ghost" href="${appHref("/now")}" id="open-sample">Смотреть пример</a>
        <a class="btn btn-ghost" href="${appHref("/clients")}">Клиенты</a>
        <a class="btn btn-ghost" href="${appHref("/demo")}">Шесть вопросов</a>
        <a class="btn btn-ghost" href="${appHref("/shop/start")}">Продаю на площадке</a>
        <a class="btn btn-ghost" href="${appHref("/deal/start")}">B2B</a>
      </div>
      <div class="stage tour" id="tour" data-step="0">
        <div class="rail" role="tablist" aria-label="Проход по экранам">
          <button type="button" class="is-on" role="tab" data-tour="0" aria-selected="true"><b>01</b><span>Повод</span></button>
          <button type="button" role="tab" data-tour="1" aria-selected="false"><b>02</b><span>Бриф</span></button>
          <button type="button" role="tab" data-tour="2" aria-selected="false"><b>03</b><span>Решение</span></button>
          <button type="button" role="tab" data-tour="3" aria-selected="false"><b>04</b><span>План</span></button>
          <button type="button" role="tab" data-tour="4" aria-selected="false"><b>05</b><span>Неделя</span></button>
        </div>
        <div class="screen-frame">
          <article class="tour-frame" data-frame="0">
            <div class="ui-top">
              <span class="ui-kicker">Повод · точки</span>
              <span class="tag">задача месяца</span>
            </div>
            <p class="tour-lead">В точках меньше людей, чем месяц назад. Реклама уже идёт, а какие звонки она принесла — не видно.</p>
            <ul class="check">
              <li><span>Вопрос</span><span>Куда отдать бюджет этого месяца?</span></li>
              <li><span>Нужно</span><span>Потолок потерь и план на следующие недели.</span></li>
            </ul>
          </article>
          <article class="tour-frame" data-frame="1" hidden>
            <div class="ui-top">
              <span class="ui-kicker">Бриф · ${escapeHtml(category.toLowerCase())}</span>
              <span class="tag">пример</span>
            </div>
            <table class="sheet">
              <tbody>
                <tr><td>Точки</td><td>${escapeHtml(category)}</td></tr>
                <tr><td>Бюджет</td><td>${escapeHtml(budget)} в месяц</td></tr>
                <tr><td>Срок</td><td>${source.brief.horizonWeeks} недель</td></tr>
                <tr class="total"><td>Пустые поля</td><td>остаются пустыми</td></tr>
              </tbody>
            </table>
          </article>
          <article class="tour-frame" data-frame="2" hidden>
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
            <p class="note">Пример расчёта. ${escapeHtml(basis)}</p>
          </article>
          <article class="tour-frame" data-frame="3" hidden>
            <div class="ui-top">
              <span class="ui-kicker">План для подрядчика</span>
              <span class="tag">${escapeHtml(range)} звонков</span>
            </div>
            <ul class="check">
              <li><span>Неделя 1</span><span>Запустить «${escapeHtml(channel)}» на ${escapeHtml(spend)}.</span></li>
              ${followUp ? `<li><span>Дальше</span><span>${escapeHtml(followUp)}</span></li>` : ""}
              <li><span>Остаток</span><span>${escapeHtml(kept)} на счёте.</span></li>
            </ul>
          </article>
          <article class="tour-frame" data-frame="4" hidden>
            <div class="ui-top">
              <span class="ui-kicker">Неделя 1 · факт примера</span>
              <span class="tag">не замер кабинета</span>
            </div>
            <ul class="check">
              <li><span>Запись</span><span>2 000 ₽, 8 звонков, источник: карта.</span></li>
              <li><span>Чтение</span><span>В пределах потолка ${escapeHtml(spend)}. Внутри диапазона ${escapeHtml(range)}.</span></li>
              <li><span>Решение</span><span>Ту же проверку продолжаем.</span></li>
            </ul>
          </article>
          <p class="tour-caption" id="tour-caption">В точках меньше людей, а отчёт подрядчика не говорит, что делать дальше.</p>
          <div class="tour-progress" aria-hidden="true"><i></i></div>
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
    return "не считаем";
  }
  return calls.low === calls.high ? String(calls.low) : `${calls.low}–${calls.high}`;
}

function callTag(view: ScreenView): string {
  const item = scenarioItems(view).find((entry) => entry.text.includes("звонк") || entry.text.startsWith("Звонки"));
  return item ? tag(item.label, item.tag.kind) : RULE;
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
      const calls = line.calls?.label ?? "Звонки по этой строке не считаем.";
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
      return "сумма проверки одного канала";
    case "maps_cabinet":
      return "оплата за весь срок";
    case "hold":
      return "сколько уже тратите";
    case "do_not_spend":
      return "новую рекламу не запускаем";
  }
}

function onboard(view: ScreenView, page: "dashboard" | "advisor" | "report" | "content"): string {
  const client = demoClient(view.source);
  if (!client) {
    return "";
  }
  const steps = [
    { page: "dashboard" as const, label: "Решение", href: appHref("/dashboard") },
    { page: "advisor" as const, label: "Почему", href: appHref("/advisor") },
    { page: client.third.page, label: client.third.label, href: `${appHref(client.third.path)}#${client.third.hash}` },
  ];
  const items = steps
    .map((step) => {
      const current = step.page === page ? ` aria-current="step"` : "";
      return `<li><a href="${step.href}"${current}>${escapeHtml(step.label)}</a></li>`;
    })
    .join("");
  return `<section class="pass onboard" aria-label="Онбординг"><p class="subhead">${escapeHtml(client.value)}</p><ol>${items}</ol></section>`;
}

function dashboard(view: ScreenView): string {
  const spend = spendItem(view);
  const calls = scenarioItems(view).find((entry) => entry.text.includes("звонк") || entry.text.startsWith("Звонки"));
  const budgetMark = view.source.origin === "brief" ? FACT : EXAMPLE;
  const title = view.source.origin === "brief" ? CATEGORY_LABELS[view.source.brief.category] : `Пример для клиента «${CATEGORY_LABELS[view.source.brief.category]}»`;
  const warnings = view.scenario.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
  const channelDetail = view.scenario.lines.length
    ? view.scenario.lines
        .map((line) => `${escapeHtml(line.name)}: ${escapeHtml(formatRub(line.spendRub))}. ${escapeHtml(line.calls?.label ?? "Звонки по этой строке не считаем.")}`)
        .join("<br>")
    : escapeHtml(view.scenario.summary);
  const callDetail = calls
    ? `${tag(calls.label, calls.tag.kind)} ${escapeHtml(calls.text)}`
    : `${RULE} В этом сценарии звонки не считаем.`;
  return `<div class="screen">${banner(view.source)}
    ${onboard(view, "dashboard")}
    ${renderPass("dashboard", view.source)}
    <header class="page-head"><div class="block-head"><div><h1>${escapeHtml(title)}</h1><p class="subhead">Сценарий «${escapeHtml(view.scenario.title)}»: бюджет, сумма на рекламу и звонки.</p></div>${hintButton("hint-scenario")}</div>${hintBody("hint-scenario", escapeHtml(view.scenario.summary))}</header>
    <section class="kpis">
      ${dashCard("hint-budget", "Бюджет", formatRub(view.source.brief.monthlyBudgetRub), view.source.origin === "brief" ? "из вашего брифа" : "цифры примера", `${budgetMark} Бюджет месяца. На рекламу уходит только сумма сценария.`)}
      ${dashCard("hint-spend", spendTitle(view), formatRub(view.scenario.spendRub), spendCaption(view), `${tag(spend.label, spend.tag.kind)} ${escapeHtml(spend.text)}`)}
      ${dashCard("hint-calls", "Звонки", callFigure(view), view.scenario.calls ? "сколько звонков ждать" : "звонки здесь не считаем", callDetail)}
      ${dashCard("hint-keep", "Остаётся", formatRub(view.scenario.unspentRub), "остаток бюджета", `${tag(spend.label, spend.tag.kind)} Остаток по другим каналам не раскладываем.`)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Канал</h2><p class="subhead">${view.scenario.lines.length ? "Какой канал открыт и сколько звонков по нему." : "В данном сценарии нет канала."}</p></div>${hintButton("hint-channel")}</div>${hintBody("hint-channel", channelDetail)}${decisionRows(view)}</section>
    <div class="split">
      <section class="block"><div class="block-head"><div><h2>План</h2><p class="subhead">Задачи на неделю для подрядчика.</p></div>${hintButton("hint-plan")}</div>${hintBody("hint-plan", "Тот же список, что ниже. Диапазон звонков — в карточке выше.")}${renderPlan(view.forecast, view.scenario.id)}</section>
      <section class="block"><div class="block-head"><div><h2>Оговорки</h2><p class="subhead">Откуда взялись суммы и диапазон.</p></div></div><ul class="warnings">${warnings}</ul></section>
    </div></div>`;
}

function sales(view: ScreenView): string {
  const spend = spendItem(view);
  const detail = `${tag(spend.label, spend.tag.kind)} По сценарию «${escapeHtml(view.scenario.title)}» можно потерять ${escapeHtml(formatRub(view.scenario.lossCeilingRub))}. Выручки на этом экране нет.`;
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Продажи", `Сценарий «${escapeHtml(view.scenario.title)}»: сколько можно потерять.`, "hint-sales", detail)}
    <section class="kpis">
      ${dashCard("hint-loss", "Потолок потерь", formatRub(view.scenario.lossCeilingRub), "предел потерь", detail)}
      ${dashCard("hint-remain", "Остаётся", formatRub(view.scenario.unspentRub), "остаток бюджета", detail)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Записи</h2><p class="subhead">Ваш расход за неделю рядом с пределом.</p></div></div>${readingBlock(view, "spend")}</section></div>`;
}

function leads(view: ScreenView): string {
  const calls = view.scenario.calls;
  const text = calls ? calls.label : "В этом сценарии звонки не считаем.";
  const body = `${callTag(view)} ${escapeHtml(text)}`;
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Лиды", `Лид в сценарии «${escapeHtml(view.scenario.title)}» — это звонок.`, "hint-leads", body)}
    <section class="kpis">
      ${dashCard("hint-lead-calls", "Звонки", callFigure(view), calls ? "сколько звонков ждать" : "звонки здесь не считаем", body)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Записи</h2><p class="subhead">Ваши звонки за неделю рядом с диапазоном.</p></div></div>${readingBlock(view, "calls")}</section></div>`;
}

function metrikaExportHistory(source: ScreenSource, drop = true): string {
  const items = briefExports(source);
  if (items.length === 0) {
    return `<p class="subhead">Файла пока нет.</p>`;
  }
  return items
    .map((text, index) => {
      const dropButton = drop
        ? ` <button type="button" class="btn btn-ghost" data-drop-export="${index}">Убрать эту вставку</button>`
        : "";
      return `<p class="week-beside">${FACT} ${escapeHtml(text)} ${tag("Источник · Яндекс Метрика", "fact")}${dropButton}</p>`;
    })
    .join("");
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
    ${screenHead("Трафик", `С какой суммы тест по «${escapeHtml(label)}» уже можно прочитать.`, "hint-traffic", "Если прайса нет, порог — наша оценка. Яндекс Карты сами не включаем: подписка длиннее, чем срок примера.")}
    <section class="block"><div class="block-head"><div><h2>Каналы</h2><p class="subhead">Сценарий «${escapeHtml(view.scenario.title)}» отмечает открытый канал.</p></div></div>
    <table class="sheet"><thead><tr><th>Канал</th><th>Порог</th><th>В сценарии</th></tr></thead><tbody>${rows}</tbody></table></section>
    <section id="export" class="block"><div class="block-head"><div><h2>Выгрузка</h2><p class="subhead">Вставленный файл станет фактом из Яндекс Метрики. Диапазон звонков от него не меняется.</p></div></div>
      ${metrikaExportHistory(view.source)}
      <form id="export-paste" class="review-form"><label>Текст или CSV<textarea name="exportText" rows="4"></textarea></label><p id="export-error"></p><button class="btn" type="submit">Записать факт</button></form></section>
    ${cabinetRead(view)}</div>`;
}

function cabinetRead(view: ScreenView): string {
  const fact = briefExports(view.source).length > 0
    ? `${metrikaExportHistory(view.source, false)}<p class="subhead">Тот же файл, что в блоке выше.</p>`
    : `<p class="subhead">Сначала вставьте файл в блок выше.</p>`;
  return `<section id="read" class="block"><div class="block-head"><div><h2>Чтение</h2><p class="subhead">Яндекс Метрика, только чтение.</p></div></div>
    ${fact}
    <p class="week-beside">${RULE} Токен сюда вводить не нужно. Отсюда нельзя менять ставки, публиковать объявления и отвечать на отзывы. Кабинет мы не открываем.</p></section>`;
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
      `<p class="week-beside">${FACT} ${escapeHtml(fact.text)}</p><p class="week-beside">${RULE} ${escapeHtml(reading.text)}</p>`,
    ];
  });
  if (rows.length === 0) {
    const empty = part === "spend" ? "Расход за неделю пока не записан." : "Звонки за неделю пока не записаны.";
    return `<p class="subhead">${empty}</p>`;
  }
  const decision = view.scenario.weekDecision
    ? `<p class="week-beside">${RULE} ${escapeHtml(view.scenario.weekDecision.text)}</p>`
    : "";
  return `${rows.join("")}${decision}`;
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
  const named = `<label>Неделя в плане<select name="planWeek"><option value="">Не выбрана</option>${weeks}</select></label>`;
  const sources = CALL_SOURCES.map(
    (source) => `<option value="${source}">${escapeHtml(CALL_SOURCE_LABELS[source])}</option>`,
  ).join("");
  const callSource = `<label>Источник звонка<select name="callSource"><option value="">Не назван</option>${sources}</select></label>`;
  return `<form id="week-count" class="week-form">${named}${channel}${spend}<label>Звонки за неделю<input name="weekCalls" type="number" min="0" step="1" /></label>${callSource}<button class="btn" type="submit">Записать в бриф</button><p id="week-error" role="alert"></p></form>`;
}

function report(view: ScreenView): string {
  return `<div class="screen">${banner(view.source)}
    ${onboard(view, "report")}
    ${renderPass("report", view.source)}
    ${screenHead("Недельный отчёт", `Что сделать по сценарию «${escapeHtml(view.scenario.title)}».`, "hint-report", escapeHtml(view.scenario.summary))}
    <section id="plan" class="block"><div class="block-head"><div><h2>План</h2><p class="subhead">Задачи на неделю для подрядчика.</p></div></div>${renderPlan(view.forecast, view.scenario.id)}</section>
    ${usefulnessForm(view)}
    <section id="sheet" class="block">${renderMeasure(view.forecast, view.scenario.id)}${weekForm(view)}</section></div>`;
}

function usefulnessForm(view: ScreenView): string {
  const buttons = [1, 2, 3, 4, 5]
    .map((score) => {
      const pressed = view.source.usefulness === score;
      const klass = pressed ? "btn" : "btn btn-ghost";
      return `<button class="${klass}" type="button" data-useful="${score}" aria-pressed="${pressed ? "true" : "false"}">${score}</button>`;
    })
    .join("");
  return `<section id="useful" class="block"><div class="block-head"><div><h2>Насколько этот план полезен?</h2><p class="subhead">Оценка остаётся у этого брифа. Расчёт она не меняет.</p></div></div><div class="account-actions" id="usefulness">${buttons}</div></section>`;
}

function advisor(view: ScreenView): string {
  return `<div class="screen">${banner(view.source)}
    ${onboard(view, "advisor")}
    ${renderPass("advisor", view.source)}
    ${screenHead("Разбор", `Варианты по брифу. Сейчас выбран «<strong id="current-scenario">${escapeHtml(view.scenario.title)}</strong>».`, "hint-advisor", "Кнопка «Показать на экранах» ставит этот вариант на дашборд и в отчёт.")}
    <section id="explain" class="stack"><div class="block-head"><div><h2>Объяснение</h2><p class="subhead">Откуда взялись цифры. Новых сумм здесь нет.</p></div></div>${renderForecast(view.forecast, view.scenario.id)}</section>
    <section id="plan" class="block"><div class="block-head"><div><h2>План</h2><p class="subhead">Задачи на неделю для подрядчика.</p></div></div>${renderPlan(view.forecast, view.scenario.id)}</section></div>`;
}

function cardChecklist(view: ScreenView): string {
  const place = view.source.brief.twogis
    ? "Москва и группа уже названы. Сумма — на разборе."
    : "Город и ценовую группу вы ещё не назвали. Сумма прайса остаётся на разборе.";
  const fields = (items: readonly string[]) => items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  return `<section id="card" class="block"><div class="block-head"><div><h2>Карточка</h2><p class="subhead">Что проверить в карточке. Сумму рекламы этот список не считает.</p></div></div>
    <h3>Яндекс Бизнес</h3>
    <ul>${fields(["Категория", "Адрес", "Часы", "Фото", "Услуги"])}</ul>
    <p class="subhead">Источник «${escapeHtml(SOURCES.yandexBusinessSubscription.title)}». Если подписка названа, срок остаётся 90, 180 или 360 дней. Цену звонка карточка не задаёт.</p>
    <h3>2ГИС</h3>
    <ul>${fields(["Рубрика", "Адрес", "Часы", "Фото", "Услуги точки"])}</ul>
    <p class="subhead">Источник «${escapeHtml(SOURCES.twogisPriceList.title)}». ${escapeHtml(place)} Другие города и пакеты сюда не копируются.</p></section>`;
}

function reviewForm(view: ScreenView): string {
  const avito = view.source.brief.category === "autoservice" ? `<option value="avito">Авито</option>` : "";
  return `<section id="review" class="block"><div class="block-head"><div><h2>Ответ на отзыв</h2><p class="subhead">Ответ можно набросать здесь. Оценку, к которой надо прийти, экран не задаёт.</p></div></div>
    <form class="review-form">
      <label>Площадка<select name="reviewPlace"><option value="yandex">Яндекс</option><option value="twogis">2ГИС</option>${avito}</select></label>
      <label>Текст отзыва<textarea name="reviewText" rows="3"></textarea></label>
      <label>Ответ<textarea name="reviewReply" rows="3"></textarea></label>
    </form>
    <p class="subhead">Ответ остаётся в этом поле и в расчёт не попадает.</p></section>`;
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
    ${screenHead("Конкуренты", `Где вас могут сравнивать, категория «${escapeHtml(label)}».`, "hint-rivals", `Сценарий «${escapeHtml(view.scenario.title)}» отмечает канал проверки. Чужих ставок здесь нет.`)}
    <section class="block"><div class="block-head"><div><h2>Площадки</h2><p class="subhead">«Проверка» — канал, который открыт в сценарии.</p></div></div><ul>${names}</ul></section>
    ${cardChecklist(view)}
    ${reviewForm(view)}</div>`;
}

function skillList(status: "ready" | "next" | "draft", from: SkillsFrom): string {
  return skillsByStatus(status)
    .map((skill) => {
      const links = skillLinks(skill, from);
      const row =
        links.length === 0
          ? ""
          : `<p class="skill-links">${links
              .map((link) => `<a href="${appHref(link.path)}${link.hash ? `#${link.hash}` : ""}">${escapeHtml(link.label)}</a>`)
              .join("")}</p>`;
      return `<li data-skill="${escapeHtml(skill.id)}" data-status="${skill.status}"><p><strong>${escapeHtml(skill.title)}</strong></p><p class="subhead">${escapeHtml(skill.note)}</p>${row}</li>`;
    })
    .join("");
}

function skills(view: ScreenView, from: SkillsFrom): string {
  const next = skillList("next", from);
  const later = next
    ? `<section class="block"><div class="block-head"><div><h2>Дальше</h2><p class="subhead">Имена следующей волны.</p></div></div><ul class="skill-list">${next}</ul></section>`
    : "";
  const back =
    from === "corridor"
      ? `<p><a href="${appHref("/week")}">К неделе</a></p>`
      : from === "shop"
        ? `<p><a href="${appHref("/shop/week")}">К неделе</a></p>`
        : from === "deal"
          ? `<p><a href="${appHref("/deal/week")}">К неделе</a></p>`
          : "";
  const head =
    from === "razbor"
      ? `${banner(view.source)}${screenHead("Навыки", "Навык открывает экран, где расчёт уже есть.", "hint-skills", "Навык берёт тот же бриф. Нового вопроса, новой суммы и нового диапазона здесь нет.")}`
      : `<header class="page-head"><h1>Навыки</h1><p>Навык открывает экран, где расчёт уже есть. Нового вопроса, новой суммы и нового диапазона здесь нет.</p></header>`;
  const klass = from === "razbor" ? "screen" : "screen corridor";
  return `<div class="${klass}">
    ${head}
    <section class="block"><div class="block-head"><div><h2>Сейчас</h2><p class="subhead">Открывают готовый экран.</p></div></div><ul class="skill-list">${skillList("ready", from)}</ul></section>
    <section class="block"><div class="block-head"><div><h2>Черновики</h2><p class="subhead">Помечены как черновик. Диапазон звонков они не заменяют.</p></div></div><ul class="skill-list">${skillList("draft", from)}</ul></section>
    ${later}
    ${back}</div>`;
}

function planTask(view: ScreenView): string {
  return planFor(view.forecast, view.scenario.id).weeks[0]?.text ?? "";
}

function draftCopy(view: ScreenView): string {
  return view.source.brief.category === "clinic" ? MEDICAL_AD_WARNING : planTask(view);
}

function rangeBeside(view: ScreenView): string {
  const calls = view.scenario.calls;
  if (!calls) {
    return "Звонки в этом сценарии не считаем.";
  }
  const range = calls.low === calls.high ? String(calls.low) : `${calls.low}–${calls.high}`;
  return `Диапазон сценария: ${range} звонков.`;
}

function content(view: ScreenView): string {
  return `<div class="screen">${banner(view.source)}
    ${onboard(view, "content")}
    ${screenHead("Контент", `Сценарий «${escapeHtml(view.scenario.title)}» считает звонки и просит назвать источник.`, "hint-content", "Тексты объявлений здесь не пишем. В плане на неделю записано, что внести: звонки и источник.")}
    <section class="block"><div class="block-head"><div><h2>Объявления</h2><p class="subhead">Тексты объявлений здесь не пишем.</p></div></div><p>${escapeHtml(MEDICAL_AD_WARNING)}</p></section>
    <section id="marking" class="block"><div class="block-head"><div><h2>Маркировка</h2><p class="subhead">Что взять из кабинета и ОРД, чтобы пометить рекламу.</p></div></div>
      <ul><li>Пометка «реклама»</li><li>Токен erid</li></ul>
      ${view.source.brief.category === "clinic" ? `<p>${escapeHtml(MEDICAL_AD_WARNING)}</p>` : ""}</section>
    <section id="draft" class="block"><div class="block-head"><div><h2>Текст для площадки</h2><p class="subhead">Черновик из задачи выбранного сценария. Диапазон звонков он не заменяет.</p></div></div>
      <p class="week-beside">${tag("Черновик", "draft")} ${escapeHtml(draftCopy(view))}</p>
      <p class="subhead">${escapeHtml(rangeBeside(view))}</p></section>
    <section id="post" class="block"><div class="block-head"><div><h2>Пост для точки</h2><p class="subhead">Одно сообщение на неделю плана. Календаря на все площадки нет.</p></div></div>
      <p class="week-beside">${tag("Черновик", "draft")} ${escapeHtml(view.source.brief.category === "clinic" ? MEDICAL_AD_WARNING : `На эту неделю. ${planTask(view)}`)}</p></section>
    <section id="place" class="block"><div class="block-head"><div><h2>Описание точки</h2><p class="subhead">Только то, что уже есть в брифе. Адрес, часы и услуги описание не дописывает.</p></div></div>
      <p class="week-beside">${tag("Черновик", "draft")} ${escapeHtml(CATEGORY_LABELS[view.source.brief.category])}. Сценарий «${escapeHtml(view.scenario.title)}».</p></section></div>`;
}

function clientCard(client: DemoClient): string {
  const forecast = runBrief(client.brief);
  const scenario = forecast.scenarios.find((item) => item.id === "test_one_channel") ?? forecast.scenarios[0];
  if (!scenario) {
    return "";
  }
  const line = scenario.lines[0];
  const channel = line?.name ?? "Канала нет";
  const calls = scenario.calls?.label ?? "Звонки здесь не считаем.";
  const warning = client.id === "clinic" ? `<p>${escapeHtml(MEDICAL_AD_WARNING)}</p>` : "";
  const fact = forecast.weekFacts[0];
  const reading = scenario.weekReadings[0];
  const recorded = fact ? `<p class="week-beside">${FACT} ${escapeHtml(fact.text)}</p>` : "";
  const read = reading ? `<p class="week-beside">${RULE} ${escapeHtml(reading.text)}</p>` : "";
  const decision = scenario.weekDecision ? `<p class="week-beside">${RULE} ${escapeHtml(scenario.weekDecision.text)}</p>` : "";
  return `<article class="block" data-demo="${client.id}"><div class="block-head"><div><h2>Пример для клиента «${escapeHtml(CATEGORY_LABELS[client.brief.category])}»</h2><p class="subhead">${escapeHtml(client.value)}</p></div></div>
    <p>${escapeHtml(scenario.title)}. ${escapeHtml(channel)}. ${escapeHtml(formatRub(scenario.spendRub))}. ${escapeHtml(calls)}</p>
    <p class="subhead">Остаётся ${escapeHtml(formatRub(scenario.unspentRub))}.</p>
    ${recorded}${read}${decision}
    ${warning}
    <a class="btn" href="${appHref("/dashboard")}?demo=${client.id}">Открыть пример</a></article>`;
}

function clients(view: ScreenView): string {
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Клиенты", "Сегмент А. Один бюджет месяца, четыре категории.", "hint-clients", "Цифры сценария считает то же ядро. Строка недели — факт примера, не замер кабинета.")}
    <div class="stack">${DEMO_CLIENTS.map((client) => clientCard(client)).join("")}</div></div>`;
}

function profileRecords(view: ScreenView): string {
  if (view.forecast.weekFacts.length === 0) {
    return "пока нет";
  }
  return view.forecast.weekFacts
    .map((fact, index) => {
      const reading = view.scenario.weekReadings[index];
      const rule = reading ? `<br>${RULE} ${escapeHtml(reading.text)}` : "";
      return `${escapeHtml(fact.text)}${rule}`;
    })
    .join("<br>");
}

function profile(view: ScreenView): string {
  const brief = view.source.brief;
  const place = brief.twogis ? `Москва, группа ${brief.twogis.priceGroup}` : "Город и группа не названы";
  const calls = view.scenario.calls?.label ?? "в этом сценарии не считаем";
  return `<div class="screen">${banner(view.source)}
    ${screenHead("Профиль", "Ответы, по которым собраны экраны.", "hint-profile", `Сценарий «${escapeHtml(view.scenario.title)}». ${escapeHtml(calls)}`)}
    <section id="account" class="block"><div class="block-head"><div><h2>Аккаунт</h2><p class="subhead">Почта и пароль хранятся в уже подключённой базе. Расчёт от входа не меняется.</p></div></div>
      <p id="account-who" class="subhead">Вход не выполнен.</p>
      <form id="sign-in" class="review-form">
        <label>Почта<input name="email" type="email" autocomplete="username" required /></label>
        <label>Пароль<input name="password" type="password" autocomplete="current-password" required minlength="8" /></label>
        <p id="account-error" class="subhead"></p>
        <div class="account-actions">
          <button class="btn" type="submit">Войти</button>
          <button class="btn btn-ghost" id="sign-up" type="button">Создать аккаунт</button>
          <button class="btn btn-ghost" id="sign-out" type="button" hidden>Выйти</button>
        </div>
      </form></section>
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
        <div><dt>Решение по неделе</dt><dd>${view.scenario.weekDecision ? escapeHtml(view.scenario.weekDecision.text) : "пока нет"}</dd></div>
        <div><dt>Оценка плана</dt><dd>${view.source.usefulness ? `${view.source.usefulness} из 5` : "пока нет"}</dd></div>
      </dl>
      <a class="btn" href="${appHref("/demo")}">Открыть бриф</a>
    </section></div>`;
}

function pictureSelect(name: string, value: PictureAnswer | undefined): string {
  return `<select name="${name}"><option value=""${value ? "" : " selected"}>Не знаю</option><option value="yes"${value === "yes" ? " selected" : ""}>Да</option><option value="no"${value === "no" ? " selected" : ""}>Нет</option></select>`;
}

function corridorNav(page: PageId): string {
  const items = CORRIDOR_STEPS.map((step) => {
    const current = step.id === page ? ` aria-current="step"` : "";
    return `<li><a href="${appHref(step.path)}"${current}>${escapeHtml(step.label)}</a></li>`;
  }).join("");
  return `<nav class="pass corridor-pass" aria-label="Путь собственника"><ol>${items}</ol></nav>`;
}

function corridorHead(title: string, lead: string): string {
  return `<header class="page-head"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(lead)}</p></header>`;
}

function corridorBanner(source: ScreenSource): string {
  const label = CATEGORY_LABELS[source.brief.category];
  const money = formatRub(source.brief.monthlyBudgetRub);
  const forget = `<button type="button" id="forget-brief">Вернуть пример</button>`;
  if (source.origin === "brief") {
    return `<p class="banner">Ваш бриф: ${escapeHtml(label)}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. ${forget}</p>`;
  }
  const reset = source.scenarioId !== "test_one_channel" || weekRecords(source.brief).length > 0 ? ` ${forget}` : "";
  const recorded = weekRecords(source.brief).length > 0 ? " Есть запись за неделю." : "";
  return `<p class="banner">Пример: ${escapeHtml(label.toLowerCase())}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель.${recorded} ${EXAMPLE}${reset}</p>`;
}

function addressNote(source: ScreenSource): string {
  const reading = readAddress(source.siteUrl);
  if (!reading) {
    return `<p>Адреса нет. Картину собираем с ваших ответов.</p>`;
  }
  return `<p>${escapeHtml(reading.note)}</p>`;
}

function plainList(lines: string[]): string {
  return `<ul class="check">${lines.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul>`;
}

function startScreen(source: ScreenSource): string {
  const own = source.origin === "brief";
  const category = own ? source.brief.category : "";
  const budget = own ? String(source.brief.monthlyBudgetRub) : "";
  const weeks = own ? String(source.brief.horizonWeeks) : "";
  const fact = own ? source.brief.currentChannels?.[0] : undefined;
  const channelOptions = category
    ? channelsFor(category)
        .map((channel) => `<option value="${escapeHtml(channel.key)}"${selected(fact?.channel ?? "", channel.key)}>${escapeHtml(channel.name)}</option>`)
        .join("")
    : "";
  const priceGroup = own ? String(source.brief.twogis?.priceGroup ?? "") : "";
  const city = own && source.brief.twogis ? "moscow" : "";
  const cabinetPrice = own ? String(source.brief.mapsCabinet?.priceRub ?? "") : "";
  const cabinetTerm = own ? String(source.brief.mapsCabinet?.termDays ?? "") : "";
  return `<div class="screen corridor">
    ${corridorNav("start")}
    ${corridorHead("Кто вы", "Категория, бюджет и срок. Адрес, текущий расход, кабинет и город можно не знать. Сайт мы не обходим.")}
    <form id="corridor-start" class="panel">
      <label>Адрес сайта или страницы точки<input name="siteUrl" type="text" value="${escapeHtml(source.siteUrl ?? "")}" placeholder="если есть" /></label>
      <label>Точки<select name="category" required><option value="">Выберите</option><option value="optics"${selected(category, "optics")}>Оптика</option><option value="clinic"${selected(category, "clinic")}>Клиника</option><option value="autoservice"${selected(category, "autoservice")}>Автосервис</option><option value="fitness"${selected(category, "fitness")}>Фитнес</option></select></label>
      <label>Бюджет в месяц, ₽<input name="monthlyBudgetRub" type="number" min="0" step="1" value="${escapeHtml(budget)}" required /></label>
      <label>Срок, недели<input name="horizonWeeks" type="number" min="1" step="1" value="${escapeHtml(weeks)}" required /></label>
      <label>Город<select name="city"><option value=""${selected(city, "")}>Не знаю</option><option value="moscow"${selected(city, "moscow")}>Москва</option></select></label>
      <label>2ГИС, группа<select name="priceGroup"><option value=""${selected(priceGroup, "")}>Не знаю</option><option value="1"${selected(priceGroup, "1")}>1</option><option value="2"${selected(priceGroup, "2")}>2</option><option value="3"${selected(priceGroup, "3")}>3</option><option value="4"${selected(priceGroup, "4")}>4</option><option value="5"${selected(priceGroup, "5")}>5</option></select></label>
      <fieldset><legend>Уже тратите</legend>
        <label>Канал<select name="currentChannel"><option value="">Нет</option>${channelOptions}</select></label>
        <label>Расход в месяц, ₽<input name="currentSpendRub" type="number" min="0" step="1" value="${fact?.monthlySpendRub ?? ""}" /></label>
        <label>Звонки в месяц, если считали<input name="currentCalls" type="number" min="0" step="1" value="${fact?.callsPerMonth ?? ""}" /></label>
      </fieldset>
      <fieldset><legend>Кабинет Яндекс Бизнеса</legend>
        <label>Сумма за весь срок, ₽<input name="cabinetPriceRub" type="number" min="1" step="1" value="${escapeHtml(cabinetPrice)}" /></label>
        <label>Срок, дни<select name="cabinetTermDays"><option value=""${selected(cabinetTerm, "")}>Не показывал</option><option value="90"${selected(cabinetTerm, "90")}>90</option><option value="180"${selected(cabinetTerm, "180")}>180</option><option value="360"${selected(cabinetTerm, "360")}>360</option></select></label>
      </fieldset>
      <button class="btn" type="submit">Дальше</button>
      <p id="error" role="alert"></p>
    </form>
    ${source.siteUrl ? addressNote(source) : ""}
    <p class="subhead"><a href="${appHref("/now")}" id="open-sample">Открыть пример оптики</a></p>
  </div>`;
}

function neighborFields(neighbors: NeighborCard[] | undefined): string {
  return [0, 1, 2]
    .map((index) => {
      const card = neighbors?.[index];
      const name = card?.name ?? "";
      const siteUrl = card?.siteUrl ?? "";
      return `<fieldset class="neighbor-slot">
        <legend>Сосед ${index + 1}</legend>
        <label>Имя<input name="neighborName${index}" type="text" value="${escapeHtml(name)}" placeholder="если знаете" /></label>
        <label>Адрес карточки или сайта<input name="neighborUrl${index}" type="text" value="${escapeHtml(siteUrl)}" placeholder="если есть" /></label>
      </fieldset>`;
    })
    .join("");
}

function neighborCards(source: ScreenSource): string {
  const cards = source.neighbors ?? [];
  if (cards.length === 0) {
    return `<p>Соседей вы не назвали. Ниже только типичные площадки категории.</p>`;
  }
  return cards
    .map((card) => {
      const address = card.siteUrl ? `<p class="subhead">${escapeHtml(card.siteUrl)}</p>` : "";
      return `<article class="neighbor-card">
        <h3>${escapeHtml(card.name)}</h3>
        ${address}
        <p>${escapeHtml(neighborCardNote(card))}</p>
        <p>Ставку и бюджет соседа не знаем.</p>
      </article>`;
    })
    .join("");
}

function nowScreen(source: ScreenSource): string {
  const view = viewOf(source);
  const picture = source.picture;
  const places = neighborPlaces(source).map((name) => `<li>${escapeHtml(name)}</li>`).join("");
  return `<div class="screen corridor">
    ${corridorNav("now")}
    ${corridorBanner(source)}
    ${corridorHead("Что сейчас", "Короткая картина. Пустой ответ числом не заполняется.")}
    ${addressNote(source)}
    <form id="corridor-now" class="panel">
      <label>Вас видно на картах?${pictureSelect("maps", picture?.maps)}</label>
      <label>Вас находят в поиске?${pictureSelect("search", picture?.search)}</label>
      <label>Реклама уже идёт?${pictureSelect("ads", picture?.ads)}</label>
      <label>Звонки считаете?${pictureSelect("callsCounted", picture?.callsCounted)}</label>
      <p class="subhead">Соседей можно назвать до трёх. Пустое имя карточку не создаёт. Страницу соседа мы не открываем.</p>
      ${neighborFields(source.neighbors)}
      <button class="btn" type="submit">Дальше</button>
    </form>
    <section class="block"><div class="block-head"><div><h2>Сейчас</h2></div></div>
      <ul class="check">
        <li><span>Карты</span><span>${escapeHtml(pictureLabel(picture?.maps))}</span></li>
        <li><span>Поиск</span><span>${escapeHtml(pictureLabel(picture?.search))}</span></li>
        <li><span>Реклама</span><span>${escapeHtml(pictureLabel(picture?.ads))}</span></li>
        <li><span>Звонки</span><span>${escapeHtml(pictureLabel(picture?.callsCounted))}</span></li>
      </ul>
    </section>
    <section class="block"><div class="block-head"><div><h2>Соседи</h2><p class="subhead">Карточка появляется, только если вы назвали имя. Чужих ставок и бюджетов здесь нет.</p></div></div>
      ${neighborCards(source)}
    </section>
    <section class="block"><div class="block-head"><div><h2>Где обычно ищут соседей</h2><p class="subhead">Типичные площадки категории «${escapeHtml(CATEGORY_LABELS[view.source.brief.category])}». Чужих ставок и бюджетов здесь нет.</p></div></div>
      <ul>${places}</ul>
    </section>
  </div>`;
}

function movesScreen(source: ScreenSource): string {
  const view = viewOf(source);
  const cards = ownerMoves(source)
    .map((move) => {
      const chosen = move.available && move.scenarioId === view.scenario.id;
      const marks =
        move.available && move.scenarioId
          ? view.explained
              .filter((item) => item.scenarioId === move.scenarioId)
              .map((item) => `<p>${escapeHtml(item.subject)}. ${escapeHtml(item.text)} ${tag(item.label, item.tag.kind)}</p>`)
              .join("")
          : "";
      const figures = move.available
        ? `<p>Уходит ${escapeHtml(formatRub(move.spendRub ?? 0))}. Остаётся ${escapeHtml(formatRub(move.unspentRub ?? 0))}. Потолок потерь ${escapeHtml(formatRub(move.ceilingRub ?? 0))}.</p><p>${escapeHtml(move.callsLabel)}.</p>${marks}`
        : `<p>Этот ход сейчас недоступен.</p>`;
      const action = move.available && move.scenarioId
        ? `<button class="btn${chosen ? "" : " btn-ghost"}" type="button" data-move="${escapeHtml(move.scenarioId)}">${chosen ? "Этот ход выбран" : "Выбрать ход"}</button>`
        : "";
      return `<article class="block${chosen ? " is-chosen" : ""}"><div class="block-head"><div><h2>${escapeHtml(move.title)}</h2><p class="subhead">${escapeHtml(move.note)}</p></div></div>${figures}${action}</article>`;
    })
    .join("");
  const warning = source.brief.category === "clinic" ? `<p>${escapeHtml(MEDICAL_AD_WARNING)}</p>` : "";
  return `<div class="screen corridor">
    ${corridorNav("moves")}
    ${corridorBanner(source)}
    ${corridorHead("Зачем и какой ход", whyLine(source))}
    ${warning}
    <div class="stack">${cards}</div>
    <section id="explain" class="block"><div class="block-head"><div><h2>Объяснение</h2><p class="subhead">Откуда взялись цифры. Новых сумм здесь нет.</p></div></div>${corridorExplain(view)}</section>
    <p><a class="btn" href="${appHref("/plan")}">К плану</a></p>
  </div>`;
}

function corridorExplain(view: ScreenView): string {
  const intro = view.explained.filter((item) => item.scenarioId === "forecast");
  const rows = [...intro, ...scenarioItems(view)]
    .map((item) => `<p>${escapeHtml(item.subject)}. ${escapeHtml(item.text)} ${tag(item.label, item.tag.kind)}</p>`)
    .join("");
  return rows;
}

function ownerContractorPlan(view: ScreenView): string {
  const plan = planFor(view.forecast, view.scenario.id);
  const weeks = plan.weeks.map((week) => `<li>Неделя ${week.week}. ${escapeHtml(week.text)}</li>`).join("");
  const plain = escapeHtml(planPlainText(view.forecast, view.scenario.id));
  return `<div class="plan"><div class="plan-head"><h3>${escapeHtml(plan.title)}</h3><button type="button" class="btn btn-ghost" data-copy-plan>Скопировать текст</button></div><ol>${weeks}</ol><pre class="plan-sheet">${plain}</pre></div>`;
}

function planScreen(source: ScreenSource): string {
  const view = viewOf(source);
  const move = moveByScenario(source, source.scenarioId);
  const scenarioId = view.scenario.id;
  return `<div class="screen corridor">
    ${corridorNav("plan")}
    ${corridorBanner(source)}
    ${corridorHead("План", `Ход «${move.title}». Что сделать самому, что отдать подрядчику и что записать.`)}
    <section class="block"><div class="block-head"><div><h2>Сами</h2></div></div>${plainList(ownerSelfSteps(scenarioId))}</section>
    <section id="plan" class="block"><div class="block-head"><div><h2>Подрядчику</h2></div></div>${ownerContractorPlan(view)}</section>
    <section class="block"><div class="block-head"><div><h2>Записать</h2></div></div>${plainList(ownerRecordSteps(source, scenarioId))}</section>
    <section id="draft" class="block"><div class="block-head"><div><h2>Текст для площадки</h2><p class="subhead">Черновик из задачи выбранного сценария. Диапазон звонков он не заменяет.</p></div></div>
      <p class="week-beside">${tag("Черновик", "draft")} ${escapeHtml(draftCopy(view))}</p></section>
    <section id="post" class="block"><div class="block-head"><div><h2>Пост для точки</h2><p class="subhead">Одно сообщение на неделю плана. Календаря на все площадки нет.</p></div></div>
      <p class="week-beside">${tag("Черновик", "draft")} ${escapeHtml(view.source.brief.category === "clinic" ? MEDICAL_AD_WARNING : `На эту неделю. ${planTask(view)}`)}</p></section>
    <section id="place" class="block"><div class="block-head"><div><h2>Описание точки</h2><p class="subhead">Только то, что уже есть в брифе. Адрес, часы и услуги описание не дописывает.</p></div></div>
      <p class="week-beside">${tag("Черновик", "draft")} ${escapeHtml(CATEGORY_LABELS[view.source.brief.category])}. Сценарий «${escapeHtml(view.scenario.title)}».</p></section>
    ${usefulnessForm(view)}
    <p><a class="btn" href="${appHref("/week")}">К неделе</a></p>
  </div>`;
}

function corridorWeekReading(view: ScreenView): string {
  const rows = view.forecast.weekFacts.flatMap((fact, index) => {
    const reading = view.scenario.weekReadings[index];
    if (!reading) {
      return [];
    }
    return [
      `<p class="week-beside">${FACT} ${escapeHtml(fact.text)} <button type="button" class="btn btn-ghost" data-drop-week="${fact.recordIndex}">Убрать эту запись</button></p><p class="week-beside">${RULE} ${escapeHtml(reading.text)}</p>`,
    ];
  });
  if (rows.length === 0) {
    return `<p class="subhead">Расход и звонки за неделю пока не записаны.</p>`;
  }
  return rows.join("");
}

function weekScreen(source: ScreenSource): string {
  const view = viewOf(source);
  const ready = source.ready;
  const tick = (name: string, checked: boolean | undefined, label: string) =>
    `<label class="ready-tick"><input type="checkbox" name="${name}"${checked ? " checked" : ""} /> ${escapeHtml(label)}</label>`;
  const phrase = launchLine(ready, view.scenario.weekDecision?.text ?? null);
  return `<div class="screen corridor">
    ${corridorNav("week")}
    ${corridorBanner(source)}
    ${corridorHead("Неделя", "Сначала готовность, потом запуск, потом запись расхода и звонков.")}
    <form id="corridor-ready" class="panel">
      ${tick("card", ready?.card, "Карточка на картах заполнена: категория, адрес, часы.")}
      ${tick("phone", ready?.phone, "Телефон на карточке принимает звонок.")}
      ${tick("callLog", ready?.callLog, "Есть куда записать звонок и откуда он пришёл.")}
      <button class="btn" type="submit">Сохранить готовность</button>
    </form>
    <p class="week-beside">${escapeHtml(phrase)}</p>
    <section id="sheet" class="block">${weekForm(view)}</section>
    ${weekFactNote(view.forecast)}
    <section class="block"><div class="block-head"><div><h2>Чтение</h2><p class="subhead">Запись рядом с потолком и диапазоном этого хода. Потолок и диапазон она не двигает.</p></div></div>${corridorWeekReading(view)}</section>
    <section id="export" class="block"><div class="block-head"><div><h2>Выгрузка</h2><p class="subhead">Вставленный файл станет фактом из Яндекс Метрики. Диапазон звонков от него не меняется.</p></div></div>
      ${metrikaExportHistory(source)}
      <form id="export-paste" class="review-form"><label>Текст или CSV<textarea name="exportText" rows="4"></textarea></label><p id="export-error"></p><button class="btn" type="submit">Записать факт</button></form></section>
    <p><a href="${appHref("/skills")}?from=corridor">Навыки</a></p>
  </div>`;
}

function pageBody(page: PageId, source: ScreenSource, market: MarketSource, deal: DealSource, from: SkillsFrom): string {
  if (isShopPage(page)) {
    return renderShopPage(page, market);
  }
  if (isDealPage(page)) {
    return renderDealPage(page, deal);
  }
  const view = page === "landing" ? null : viewOf(source);
  switch (page) {
    case "landing":
      return landing();
    case "start":
      return startScreen(source);
    case "now":
      return nowScreen(source);
    case "moves":
      return movesScreen(source);
    case "plan":
      return planScreen(source);
    case "week":
      return weekScreen(source);
    case "demo":
      return `<div class="screen">${renderPass("demo", source)}${screenHead("Бриф", "Шесть ответов, и мы покажем варианты.", "hint-brief", "У каждой цифры останется подпись. План возьмём из выбранного варианта.")}${weekFactNote((view as ScreenView).forecast)}${demoForm(source.brief)}<section id="result" class="stack"></section><section id="plan" class="block"></section><section id="sheet" class="block"></section></div>`;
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
      return skills(view as ScreenView, from);
    case "clients":
      return clients(view as ScreenView);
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

export function renderDocument(
  pathname: string,
  source: ScreenSource = sampleSource(),
  market: MarketSource = sampleMarketSource(),
  deal: DealSource = sampleDealSource(),
  search = "",
): string {
  const page = pageFromPath(pathname);
  const from = skillsFromSearch(search);
  const body = pageBody(page, source, market, deal, from);
  if (page === "landing") {
    return body;
  }
  if (isOwnerPage(page) || isCorridorPage(page) || (page === "skills" && from !== "razbor")) {
    return `<div class="corridor-shell"><header class="corridor-top">${brand()}<a href="${appHref("/dashboard")}">Разбор</a></header><main class="content">${body}</main></div>`;
  }
  return `<div class="shell">${sidebar(page)}<main class="content">${body}</main></div>`;
}
