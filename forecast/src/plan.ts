import type { LocalForecast, LocalScenario, ScenarioId } from "./types.ts";
import { formatRub } from "./twogis.ts";

const READABLE_WEEKS = 4;

export interface WeekAction {
  week: number;
  text: string;
}

export interface ActionPlan {
  scenarioId: ScenarioId;
  title: string;
  lossCeilingRub: number;
  weeks: WeekAction[];
}

function windowWeeks(horizonWeeks: number): number {
  return Math.min(READABLE_WEEKS, Math.max(1, horizonWeeks));
}

function numbered(count: number, textFor: (week: number) => string): WeekAction[] {
  return Array.from({ length: count }, (_, index) => {
    const week = index + 1;
    return { week, text: textFor(week) };
  });
}

function planDoNotSpend(forecast: LocalForecast, scenario: LocalScenario): ActionPlan {
  const count = windowWeeks(forecast.horizonWeeks);
  return {
    scenarioId: scenario.id,
    title: scenario.title,
    lossCeilingRub: scenario.lossCeilingRub,
    weeks: numbered(count, (week) =>
      week === 1
        ? "Рекламу не запускать. Потолок потерь — 0 ₽."
        : "Записывать число звонков и источник: карта, поиск, вывеска, повторный.",
    ),
  };
}

function planTest(forecast: LocalForecast, scenario: LocalScenario): ActionPlan {
  const line = scenario.lines[0];
  const name = line?.name ?? "канал";
  const spend = formatRub(scenario.spendRub);
  const ceiling = formatRub(scenario.lossCeilingRub);
  const range = scenario.calls
    ? `На экране уже есть диапазон: ${scenario.calls.label}. План не подменяет его одной целью.`
    : "Звонки не обещаем.";
  const count = windowWeeks(forecast.horizonWeeks);
  return {
    scenarioId: scenario.id,
    title: scenario.title,
    lossCeilingRub: scenario.lossCeilingRub,
    weeks: numbered(count, (week) =>
      week === 1
        ? `Запустить только «${name}» на ${spend}. Остаток не распределять. Потолок потерь — ${ceiling}. ${range}`
        : "Записывать фактические звонки и источник. Другие каналы не включать.",
    ),
  };
}

function planHold(forecast: LocalForecast, scenario: LocalScenario): ActionPlan {
  const lines = scenario.lines.map((line) => `«${line.name}» ${formatRub(line.spendRub)}`).join(", ");
  const blind = scenario.lines.some((line) => line.calls === null);
  const count = windowWeeks(forecast.horizonWeeks);
  return {
    scenarioId: scenario.id,
    title: scenario.title,
    lossCeilingRub: scenario.lossCeilingRub,
    weeks: numbered(count, (week) => {
      if (week !== 1) {
        return "Снова записывать звонки. Прошлый факт не обещает следующий период.";
      }
      const caution = blind ? " Где числа звонков нет, расход не усиливать." : "";
      return `Оставить текущий расход и не увеличивать его: ${lines}.${caution}`;
    }),
  };
}

function planMapsCabinet(scenario: LocalScenario): ActionPlan {
  return {
    scenarioId: scenario.id,
    title: scenario.title,
    lossCeilingRub: scenario.lossCeilingRub,
    weeks: [
      {
        week: 1,
        text: `Оплатить ${formatRub(scenario.spendRub)} за срок из кабинета. Это не тест на 4 недели, прогноз звонков не строится.`,
      },
    ],
  };
}

export function planFor(forecast: LocalForecast, scenarioId: ScenarioId): ActionPlan {
  const scenario = forecast.scenarios.find((item) => item.id === scenarioId);
  if (!scenario) {
    throw new Error(`В прогнозе нет сценария ${scenarioId}`);
  }

  switch (scenario.id) {
    case "do_not_spend":
      return planDoNotSpend(forecast, scenario);
    case "test_one_channel":
      return planTest(forecast, scenario);
    case "hold":
      return planHold(forecast, scenario);
    case "maps_cabinet":
      return planMapsCabinet(scenario);
  }
}
