import { planFor } from "../../forecast/src/index.ts";
import type { LocalForecast, ScenarioId } from "../../forecast/src/index.ts";

/** The weekly plan as plain text. Same sentences the screen already shows. */
export function planPlainText(forecast: LocalForecast, scenarioId: ScenarioId): string {
  const plan = planFor(forecast, scenarioId);
  return [plan.title, ...plan.weeks.map((week) => `Неделя ${week.week}. ${week.text}`)].join("\n");
}
