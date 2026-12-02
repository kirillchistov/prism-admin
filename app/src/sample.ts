import { explainForecast, runBrief } from "../../forecast/src/index.ts";
import type { ExplanationItem, LocalForecast, LocalScenario } from "../../forecast/src/index.ts";

/** Fixed illustration. Numbers come from the kernel, not from a measured cabinet. */
export const SAMPLE_BRIEF = {
  category: "optics" as const,
  monthlyBudgetRub: 100_000,
  horizonWeeks: 8,
};

export function sampleForecast(): LocalForecast {
  return runBrief(SAMPLE_BRIEF);
}

export function sampleTest(forecast: LocalForecast = sampleForecast()): LocalScenario {
  const scenario = forecast.scenarios.find((item) => item.id === "test_one_channel");
  if (!scenario) {
    throw new Error("В примере нет теста одного канала");
  }
  return scenario;
}

export function sampleExplanation(forecast: LocalForecast = sampleForecast()): ExplanationItem[] {
  return explainForecast(forecast);
}
