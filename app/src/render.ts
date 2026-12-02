import { explainForecast, planFor } from "../../forecast/src/index.ts";
import type { ExplanationItem, LocalForecast, ScenarioId } from "../../forecast/src/index.ts";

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

export function renderForecast(forecast: LocalForecast): string {
  const explained = explainForecast(forecast);
  const intro = explained.filter((item) => item.scenarioId === "forecast").map(itemHtml).join("");
  const cards = forecast.scenarios
    .map((scenario) => {
      const rows = explained.filter((item) => item.scenarioId === scenario.id).map(itemHtml).join("");
      const warnings = scenario.warnings.map((warning) => `<li>${escapeHtml(warning)}</li>`).join("");
      return `<article class="card"><h2>${escapeHtml(scenario.title)}</h2>${rows}<ul class="warnings">${warnings}</ul><button type="button" data-scenario="${escapeHtml(scenario.id)}">План</button></article>`;
    })
    .join("");
  return `${intro}${cards}`;
}

export function renderPlan(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const plan = planFor(forecast, scenarioId);
  const weeks = plan.weeks
    .map((week) => `<li>Неделя ${week.week}. ${escapeHtml(week.text)}</li>`)
    .join("");
  return `<div class="plan"><h2>${escapeHtml(plan.title)}</h2><ol>${weeks}</ol></div>`;
}
