import type { LocalForecast, LocalScenario, ScenarioId } from "./types.ts";

export interface MeasureLine {
  field: string;
  how: string;
}

export interface MeasureSheet {
  scenarioId: ScenarioId;
  lines: MeasureLine[];
}

const SOURCE = "Карта, поиск, вывеска или повторный.";

function sheet(scenario: LocalScenario, lines: MeasureLine[]): MeasureSheet {
  return { scenarioId: scenario.id, lines };
}

function quoted(scenario: LocalScenario): string {
  return scenario.lines.map((line) => `«${line.name}»`).join(", ");
}

function measureDoNotSpend(scenario: LocalScenario): MeasureSheet {
  return sheet(scenario, [
    { field: "Звонки", how: "Число за неделю." },
    { field: "Источник", how: SOURCE },
    { field: "Площадка", how: "Площадок в чеклисте нет." },
  ]);
}

function measureTest(scenario: LocalScenario): MeasureSheet {
  const name = quoted(scenario) || "канал сценария";
  return sheet(scenario, [
    { field: "Площадка", how: `Только ${name}.` },
    { field: "Расход", how: "Фактическая сумма за неделю. Потолок остаётся в плане." },
    { field: "Звонки", how: "Число за неделю. Диапазон на экране остаётся диапазоном." },
    { field: "Источник", how: SOURCE },
  ]);
}

function measureHold(scenario: LocalScenario): MeasureSheet {
  const lines: MeasureLine[] = [
    { field: "Площадка", how: quoted(scenario) },
    { field: "Расход", how: "Текущая сумма, без увеличения." },
    { field: "Звонки", how: "Число за неделю. Прошлый факт остаётся прошлым фактом." },
  ];
  if (scenario.lines.some((line) => line.calls === null)) {
    lines.push({ field: "Пустое число", how: "Где звонков в факте не было, расход остаётся прежним." });
  }
  lines.push({ field: "Источник", how: SOURCE });
  return sheet(scenario, lines);
}

function measureCabinet(scenario: LocalScenario): MeasureSheet {
  return sheet(scenario, [
    { field: "Оплата", how: "Весь срок кабинета, не отдельная неделя." },
    { field: "Звонки", how: "Факт можно записать. В прогноз сценария он не входит." },
    { field: "Площадка", how: "Другую площадку чеклист не подставляет." },
  ]);
}

export function measureFor(forecast: LocalForecast, scenarioId: ScenarioId): MeasureSheet {
  const scenario = forecast.scenarios.find((item) => item.id === scenarioId);
  if (!scenario) {
    throw new Error(`В прогнозе нет сценария ${scenarioId}`);
  }

  switch (scenario.id) {
    case "do_not_spend":
      return measureDoNotSpend(scenario);
    case "test_one_channel":
      return measureTest(scenario);
    case "hold":
      return measureHold(scenario);
    case "maps_cabinet":
      return measureCabinet(scenario);
  }
}
