import { MAX_HORIZON_WEEKS, MIN_READABLE_WEEKS } from "./channels.ts";
import { formatRub } from "./twogis.ts";

export interface DealWeek {
  spendRub?: number;
  inquiries?: number;
  talks?: number;
  taken?: number;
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
  managerName?: string;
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
  if (brief.managerName !== undefined && !brief.managerName.trim()) {
    throw new Error("Пустое имя менеджера в бриф не пишется");
  }
  for (const week of brief.weekCounts ?? []) {
    assertCount(week.spendRub, "spendRub", true);
    assertCount(week.inquiries, "inquiries", true);
    assertCount(week.talks, "talks", true);
    assertCount(week.taken, "taken", true);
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

export interface DealWeekFact {
  text: string;
}

export interface DealWeekReading {
  text: string;
}

export interface DealWeekDecision {
  text: string;
}

function weekHasFact(week: DealWeek): boolean {
  return (
    week.spendRub !== undefined ||
    week.inquiries !== undefined ||
    week.talks !== undefined ||
    week.taken !== undefined ||
    week.deals !== undefined
  );
}

function weekFactText(week: DealWeek): string {
  const spend = week.spendRub === undefined ? "расход не назван" : `расход ${formatRub(week.spendRub)}`;
  const inquiries = week.inquiries === undefined ? "заявки не названы" : `заявки: ${week.inquiries}`;
  const talks = week.talks === undefined ? "разговоры не названы" : `разговоры: ${week.talks}`;
  const taken = week.taken === undefined ? "до менеджера не названо" : `до менеджера: ${week.taken}`;
  const deals = week.deals === undefined ? "сделки не названы" : `сделки: ${week.deals}`;
  return `За неделю: ${spend}, ${inquiries}, ${talks}, ${taken}, ${deals}.`;
}

export function dealWeekFacts(brief: DealBrief): DealWeekFact[] {
  return (brief.weekCounts ?? []).flatMap((week) => (weekHasFact(week) ? [{ text: weekFactText(week) }] : []));
}

export function dealWeekReadings(brief: DealBrief): DealWeekReading[] {
  return (brief.weekCounts ?? []).flatMap((week) => {
    if (!weekHasFact(week)) {
      return [];
    }
    const talks =
      week.talks === undefined
        ? "Разговоры менеджера не названы."
        : `Разговоры менеджера: ${week.talks}. Это факт записи.`;
    const taken =
      week.taken === undefined
        ? "Заявка дошла до менеджера — не названо."
        : `Заявка дошла до менеджера: ${week.taken}. Сделку из этого числа не считаем.`;
    const deals = week.deals === undefined ? "Сделки не названы." : `Названные сделки: ${week.deals}.`;
    return [{ text: `${talks} ${taken} ${deals} Одна неделя циклом сделки не считается. Сделку из расхода не считаем.` }];
  });
}

export function dealWeekDecision(brief: DealBrief, scenarioId: DealScenarioId): DealWeekDecision | null {
  const latest = [...(brief.weekCounts ?? [])].reverse().find(weekHasFact);
  if (!latest) {
    return null;
  }
  const cycle = "Одна неделя циклом сделки не считается.";
  if (scenarioId === "do_not_spend") {
    return { text: `Рекламу не запускаем. ${cycle}` };
  }
  if (scenarioId === "hold") {
    return { text: `Названный расход оставляем. Сделку из расхода не считаем. ${cycle}` };
  }
  return { text: `Проверку продолжаем. Сделку из расхода не считаем. ${cycle}` };
}

export function dealCostToDeal(brief: DealBrief): string {
  const spend = brief.currentSpendRub;
  const inquiries = brief.currentInquiries;
  const deals = brief.currentDeals;
  if (spend === undefined || inquiries === undefined || deals === undefined) {
    return "Стоимость до сделки не считаем: расход, заявки и сделки должны быть названы все три.";
  }
  if (deals === 0) {
    return "Сделки названы нулём. Стоимость до сделки не считаем.";
  }
  const inquiry =
    inquiries === 0
      ? "Заявки названы нулём. Стоимость заявки не считаем."
      : `На одну заявку приходится ${formatRub(spend / inquiries)}.`;
  return `На одну названную сделку приходится ${formatRub(spend / deals)}. ${inquiry} Это деление названных сумм, не средняя по отрасли.`;
}

export function withoutDealWeek(brief: DealBrief, recordIndex: number): DealBrief {
  const records = brief.weekCounts ?? [];
  if (!Number.isInteger(recordIndex) || recordIndex < 0 || recordIndex >= records.length) {
    return brief;
  }
  const next: DealBrief = { ...brief };
  const rest = records.filter((_, index) => index !== recordIndex);
  if (rest.length > 0) {
    next.weekCounts = rest;
  } else {
    delete next.weekCounts;
  }
  return next;
}
