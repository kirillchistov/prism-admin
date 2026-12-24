import { MAX_HORIZON_WEEKS, MIN_READABLE_WEEKS } from "./channels.ts";

export interface DealWeek {
  spendRub?: number;
  inquiries?: number;
  talks?: number;
  deals?: number;
}

export interface DealBrief {
  monthlyBudgetRub: number;
  horizonWeeks: number;
  dealCycleWeeks?: number;
  currentSpendRub?: number;
  currentInquiries?: number;
  currentDeals?: number;
  testSpendRub?: number;
  weekCounts?: readonly DealWeek[];
}

export type DealScenarioId = "do_not_spend" | "hold" | "test_one_channel";

export interface DealScenario {
  id: DealScenarioId;
  title: string;
  summary: string;
  spendRub: number;
  unspentRub: number;
  lossCeilingRub: number;
  resultLabel: string;
}

export interface DealForecast {
  horizonWeeks: number;
  outcome: "inquiries";
  scenarios: DealScenario[];
  warnings: string[];
}

function assertCount(value: number | undefined, field: string, allowZero: boolean): void {
  if (value === undefined) {
    return;
  }
  if (!Number.isInteger(value) || value < (allowZero ? 0 : 1)) {
    throw new Error(`${field} должен быть целым числом ${allowZero ? "≥ 0" : "> 0"}`);
  }
}

function assertDealBrief(brief: DealBrief): void {
  if (!Number.isInteger(brief.monthlyBudgetRub) || brief.monthlyBudgetRub < 0) {
    throw new Error("monthlyBudgetRub должен быть целым числом ≥ 0");
  }
  if (!Number.isInteger(brief.horizonWeeks) || brief.horizonWeeks < 1) {
    throw new Error("horizonWeeks должен быть целым числом ≥ 1");
  }
  assertCount(brief.dealCycleWeeks, "dealCycleWeeks", false);
  assertCount(brief.currentSpendRub, "currentSpendRub", true);
  assertCount(brief.currentInquiries, "currentInquiries", true);
  assertCount(brief.currentDeals, "currentDeals", true);
  assertCount(brief.testSpendRub, "testSpendRub", true);
  if (brief.testSpendRub !== undefined && brief.testSpendRub > brief.monthlyBudgetRub) {
    throw new Error("Сумма проверки не больше бюджета");
  }
  for (const week of brief.weekCounts ?? []) {
    assertCount(week.spendRub, "spendRub", true);
    assertCount(week.inquiries, "inquiries", true);
    assertCount(week.talks, "talks", true);
    assertCount(week.deals, "deals", true);
  }
}

function resultLabel(brief: DealBrief): string {
  const inquiries = brief.currentInquiries === undefined ? "заявки не названы" : `заявки: ${brief.currentInquiries}`;
  const deals = brief.currentDeals === undefined ? "сделки не названы" : `сделки: ${brief.currentDeals}`;
  return `${inquiries}. ${deals}. Сделку из расхода не считаем.`;
}

export function runDealBrief(brief: DealBrief): DealForecast {
  assertDealBrief(brief);
  const warnings: string[] = [];
  if (brief.horizonWeeks > MAX_HORIZON_WEEKS) {
    warnings.push(`Демо не обещает исход дальше ${MAX_HORIZON_WEEKS} недель.`);
  }
  if (brief.dealCycleWeeks !== undefined && brief.horizonWeeks < brief.dealCycleWeeks) {
    warnings.push("Срок короче названного цикла сделки. Одна неделя циклом не считается.");
  }
  if (brief.currentDeals === undefined) {
    warnings.push("Связь со сделкой не названа, поэтому её нет в расчёте.");
  }
  const budget = brief.monthlyBudgetRub;
  const label = resultLabel(brief);
  const scenarios: DealScenario[] = [
    {
      id: "do_not_spend",
      title: "Не тратить",
      summary: "Рекламу не запускаем. Потолок потерь 0 ₽. Сначала записываем заявки и разговоры.",
      spendRub: 0,
      unspentRub: budget,
      lossCeilingRub: 0,
      resultLabel: label,
    },
  ];
  if (brief.currentSpendRub !== undefined) {
    scenarios.push({
      id: "hold",
      title: "Держать текущий расход",
      summary: "Оставляем названный расход. Новых сделок из него не обещаем.",
      spendRub: brief.currentSpendRub,
      unspentRub: Math.max(0, budget - brief.currentSpendRub),
      lossCeilingRub: brief.currentSpendRub,
      resultLabel: label,
    });
  }
  const testSpend = brief.testSpendRub;
  if (testSpend !== undefined && testSpend > 0 && brief.horizonWeeks >= MIN_READABLE_WEEKS) {
    scenarios.push({
      id: "test_one_channel",
      title: "Проверить один канал",
      summary: "Тратим только названную сумму проверки. Исход — заявки, которые менеджер признал, не закрытая сделка.",
      spendRub: testSpend,
      unspentRub: budget - testSpend,
      lossCeilingRub: testSpend,
      resultLabel: label,
    });
  }
  return {
    horizonWeeks: brief.horizonWeeks,
    outcome: "inquiries",
    scenarios,
    warnings,
  };
}
