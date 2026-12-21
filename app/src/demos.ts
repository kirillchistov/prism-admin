import type { LocalBrief } from "../../forecast/src/index.ts";
import { SAMPLE_BRIEF } from "./sample.ts";
import type { ScreenSource } from "./session.ts";

export interface DemoClient {
  id: "optics" | "clinic" | "autoservice" | "fitness";
  brief: LocalBrief;
  value: string;
  third: { page: "report" | "content"; label: string; path: "/report" | "/content"; hash: "plan" | "draft" };
}

/** Four segment-A examples. Same month and horizon; the kernel decides the channel. */
export const DEMO_CLIENTS: readonly DemoClient[] = [
  {
    id: "optics",
    brief: {
      ...SAMPLE_BRIEF,
      weekCounts: [{ channel: "twogis", spendRub: 2_000, calls: 8, planWeek: 1, callSource: "map" }],
    },
    value: "Бюджет месяца: одна проверка на 10% (10 000 ₽).",
    third: { page: "report", label: "Подрядчику", path: "/report", hash: "plan" },
  },
  {
    id: "clinic",
    brief: {
      category: "clinic",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      weekCounts: [{ channel: "twogis", spendRub: 1_500, calls: 2, planWeek: 1, callSource: "search" }],
    },
    value: "Тот же вопрос про звонки. Текст объявления для медуслуг этот пример не пишет.",
    third: { page: "content", label: "Тексты", path: "/content", hash: "draft" },
  },
  {
    id: "autoservice",
    brief: {
      category: "autoservice",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      weekCounts: [{ channel: "avito", spendRub: 9_000, calls: 6, planWeek: 1, callSource: "sign" }],
    },
    value: "Для автосервиса канал проверки считается заново. Авито входит в расчёт.",
    third: { page: "report", label: "Подрядчику", path: "/report", hash: "plan" },
  },
  {
    id: "fitness",
    brief: {
      category: "fitness",
      monthlyBudgetRub: 100_000,
      horizonWeeks: 8,
      weekCounts: [{ channel: "twogis", spendRub: 2_000, calls: 7, planWeek: 1, callSource: "repeat" }],
    },
    value: "Как у оптики: проверка в 2ГИС. Авито в расчёт не входит.",
    third: { page: "report", label: "Подрядчику", path: "/report", hash: "plan" },
  },
];

export function demoClientById(id: string | null): DemoClient | undefined {
  return DEMO_CLIENTS.find((client) => client.id === id);
}

export function demoClient(source: ScreenSource): DemoClient | undefined {
  if (source.origin !== "sample") {
    return undefined;
  }
  return DEMO_CLIENTS.find(
    (client) =>
      client.brief.category === source.brief.category &&
      client.brief.monthlyBudgetRub === source.brief.monthlyBudgetRub &&
      client.brief.horizonWeeks === source.brief.horizonWeeks,
  );
}
