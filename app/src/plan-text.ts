import { measureFor, planFor } from "../../forecast/src/index.ts";
import type { LocalForecast, ScenarioId } from "../../forecast/src/index.ts";

/** Plan weeks and the recording sheet. Same sentences the screen already shows. */
export function planPlainText(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const plan = planFor(forecast, scenarioId);
  const weeks = plan.weeks.map((week) => `Неделя ${week.week}. ${week.text}`);
  const sheet = measureFor(forecast, scenarioId).lines.map((line) => `${line.field}. ${line.how}`);
  return [plan.title, ...weeks, "", "Что записать", ...sheet].join("\n");
}
