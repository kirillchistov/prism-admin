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

function recordedBeside(forecast: LocalForecast, scenarioId: ScenarioId): string {
  if (forecast.weekFacts.length === 0) {
    return `<p class="week-beside"><span class="tag" data-kind="rule">правило, не замер</span> Запись за неделю вносится на листе и появляется здесь.</p>`;
  }
  const readings = forecast.scenarios.find((item) => item.id === scenarioId)?.weekReadings ?? [];
  const facts = forecast.weekFacts
    .map((fact, index) => {
      const reading = readings[index];
      const rule = reading
        ? `<p class="week-beside"><span class="tag" data-kind="rule">правило, не замер</span> ${escapeHtml(reading.text)}</p>`
        : "";
      return `<p class="week-beside"><span class="tag" data-kind="fact">факт</span> ${escapeHtml(fact.text)}</p>${rule}`;
    })
    .join("");
  return `${facts}<p class="week-beside"><span class="tag" data-kind="rule">правило, не замер</span> Потолок и диапазон остаются в неделях выше.</p>`;
}

export function renderMeasure(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const rows = measureFor(forecast, scenarioId).lines
    .map((line) => `<tr><td>${escapeHtml(line.field)}</td><td>${escapeHtml(line.how)}</td></tr>`)
    .join("");
  return `<div class="block-head"><div><h2>Что записать</h2><p class="subhead">Эти записи на следующем брифе становятся фактом.</p></div></div><table class="sheet"><thead><tr><th>Поле</th><th>Как записать</th></tr></thead><tbody>${rows}</tbody></table><p class="subhead">Лист называет поля. Сумму и диапазон звонков он не задаёт заново. Источник звонка в запись не входит.</p>`;
}

export function renderPlan(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const plan = planFor(forecast, scenarioId);
  const weeks = plan.weeks
    .map((week) => `<li>Неделя ${week.week}. ${escapeHtml(week.text)}</li>`)
    .join("");
  const plain = escapeHtml(planPlainText(forecast, scenarioId));
  return `<div class="plan"><div class="plan-head"><h2>${escapeHtml(plan.title)}</h2><button type="button" class="btn btn-ghost" data-copy-plan>Скопировать текст</button></div><ol>${weeks}</ol>${recordedBeside(forecast, scenarioId)}<pre class="plan-sheet">${plain}</pre></div>`;
}
