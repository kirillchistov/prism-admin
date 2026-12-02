import { SOURCES } from "./sources.ts";
import type { Evidence, LocalForecast, ScenarioId } from "./types.ts";
import { formatRub } from "./twogis.ts";

export type ExplanationTag = Evidence | { kind: "rule"; reason: string };

export interface ExplanationItem {
  scenarioId: ScenarioId | "forecast";
  subject: string;
  text: string;
  tag: ExplanationTag;
  /** UI must show this. A bare number hides what kind of claim it is. */
  label: string;
}

function labelFor(tag: ExplanationTag): string {
  switch (tag.kind) {
    case "fact":
      return "факт";
    case "assumption":
      return "допущение, не замер";
    case "benchmark":
      return `бенчмарк · ${SOURCES[tag.sourceId].title}`;
    case "rule":
      return "правило, не замер";
  }
}

function item(
  scenarioId: ExplanationItem["scenarioId"],
  subject: string,
  text: string,
  tag: ExplanationTag,
): ExplanationItem {
  return { scenarioId, subject, text, tag, label: labelFor(tag) };
}

const NO_CALLS: ExplanationTag = {
  kind: "rule",
  reason: "Цены звонка нет, диапазон не строится.",
};

export function explainForecast(forecast: LocalForecast): ExplanationItem[] {
  const items: ExplanationItem[] = [
    item("forecast", "Исход", "Считаем звонки. Выручку не обещаем.", {
      kind: "rule",
      reason: "Исход демо — звонки.",
    }),
  ];

  for (const scenario of forecast.scenarios) {
    if (scenario.lines.length === 0) {
      items.push(
        item(scenario.id, scenario.title, "Рекламу не запускаем. Потолок потерь — 0 ₽.", {
          kind: "rule",
          reason: "Нет читаемого теста, поэтому расход не рекомендуем.",
        }),
      );
      continue;
    }

    for (const line of scenario.lines) {
      items.push(item(scenario.id, line.name, `Расход ${formatRub(line.spendRub)}.`, line.evidence));
      items.push(
        item(
          scenario.id,
          line.name,
          line.calls ? line.calls.label : "Звонки не считаем.",
          line.calls ? line.calls.evidence : NO_CALLS,
        ),
      );
    }
  }

  return items;
}
