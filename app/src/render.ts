import { explainForecast, measureFor, planFor } from "../../forecast/src/index.ts";
import type { ExplanationItem, LocalForecast, ScenarioId } from "../../forecast/src/index.ts";
import { planPlainText } from "./plan-text.ts";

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

function itemHtml(item: ExplanationItem): string {
  return `<p>${escapeHtml(item.subject)}. ${escapeHtml(item.text)} <span class="tag" data-kind="${escapeHtml(item.tag.kind)}">${escapeHtml(item.label)}</span></p>`;
}

export function renderForecast(forecast: LocalForecast, selectedId: ScenarioId | null = null): string {
  const explained = explainForecast(forecast);
  const intro = explained.filter((item) => item.scenarioId === "forecast").map(itemHtml).join("");
  const cards = forecast.scenarios
    .map((scenario) => {
      const rows = explained.filter((item) => item.scenarioId === scenario.id).map(itemHtml).join("");
      const warnings = scenario.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
      const chosen = scenario.id === selectedId;
      const action = chosen ? "Сейчас на экранах" : "Показать на экранах";
      return `<article class="card${chosen ? " is-chosen" : ""}"><h2>${escapeHtml(scenario.title)}</h2>${rows}<ul class="warnings">${warnings}</ul><button type="button" class="btn${chosen ? "" : " btn-ghost"}" data-scenario="${escapeHtml(scenario.id)}"${chosen ? " aria-current=\"true\"" : ""}>${action}</button></article>`;
    })
    .join("");
  return `${intro}${cards}`;
}

function factBlock(text: string, recordIndex: number, reading: string | undefined): string {
  const rule = reading
    ? `<p class="week-beside"><span class="tag" data-kind="rule">Правило</span> ${escapeHtml(reading)}</p>`
    : "";
  return `<p class="week-beside"><span class="tag" data-kind="fact">Факт</span> ${escapeHtml(text)} <button type="button" class="btn btn-ghost" data-drop-week="${recordIndex}">Убрать эту запись</button></p>${rule}`;
}

export function renderMeasure(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const rows = measureFor(forecast, scenarioId).lines
    .map((line) => `<tr><td>${escapeHtml(line.field)}</td><td>${escapeHtml(line.how)}</td></tr>`)
    .join("");
  return `<div class="block-head"><div><h2>Чеклист</h2><p class="subhead">Что внести, чтобы в следующий раз это была ваша цифра.</p></div></div><table class="sheet"><thead><tr><th>Поле</th><th>Как записать</th></tr></thead><tbody>${rows}</tbody></table><p class="subhead">Здесь только поля для записи. Сумму и диапазон звонков чеклист заново не считает. Источник звонка в расчёт не входит.</p>`;
}

export function renderPlan(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const plan = planFor(forecast, scenarioId);
  const scenario = forecast.scenarios.find((item) => item.id === scenarioId);
  const readings = scenario?.weekReadings ?? [];
  const inPlan = new Set(plan.weeks.map((week) => week.week));
  const beside = new Map<number, string[]>();
  const loose: string[] = [];
  forecast.weekFacts.forEach((fact, index) => {
    const block = factBlock(fact.text, fact.recordIndex, readings[index]?.text);
    if (fact.planWeek !== undefined && inPlan.has(fact.planWeek)) {
      const list = beside.get(fact.planWeek) ?? [];
      list.push(block);
      beside.set(fact.planWeek, list);
    } else {
      loose.push(block);
    }
  });
  const weeks = plan.weeks
    .map((week) => `<li>Неделя ${week.week}. ${escapeHtml(week.text)}${(beside.get(week.week) ?? []).join("")}</li>`)
    .join("");
  const tail =
    forecast.weekFacts.length === 0
      ? `<p class="week-beside"><span class="tag" data-kind="rule">Правило</span> Запись за неделю появится здесь, когда вы заполните чеклист.</p>`
      : `${loose.join("")}<p class="week-beside"><span class="tag" data-kind="rule">Правило</span> Предел потерь и диапазон звонков — в задачах выше.</p>`;
  const decision = scenario?.weekDecision
    ? `<p class="week-beside"><span class="tag" data-kind="rule">Правило</span> ${escapeHtml(scenario.weekDecision.text)}</p>`
    : "";
  const plain = escapeHtml(planPlainText(forecast, scenarioId));
  return `<div class="plan"><div class="plan-head"><h2>${escapeHtml(plan.title)}</h2><button type="button" class="btn btn-ghost" data-copy-plan>Скопировать текст</button></div><ol>${weeks}</ol>${tail}${decision}<pre class="plan-sheet">${plain}</pre></div>`;
}
