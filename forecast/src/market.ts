import { MAX_HORIZON_WEEKS } from "./channels.ts";

export const MARKETPLACES = ["wildberries", "ozon", "yandex_market"] as const;
export type Marketplace = (typeof MARKETPLACES)[number];

export const MARKETPLACE_LABELS: Record<Marketplace, string> = {
  wildberries: "Wildberries",
  ozon: "Ozon",
  yandex_market: "Яндекс Маркет",
};

export interface MarketSku {
  name: string;
  priceRub?: number;
  commissionRub?: number;
  logisticsRub?: number;
  costRub?: number;
  promoRub?: number;
}

export interface MarketWeek {
  orders?: number;
  commissionRub?: number;
  promoRub?: number;
}

export interface MarketBrief {
  marketplace: Marketplace;
  monthlyBudgetRub: number;
  horizonWeeks: number;
  sku?: MarketSku;
  weekCounts?: readonly MarketWeek[];
}

export type MarketScenarioId = "do_not_promote" | "keep_promo" | "cut_promo";

export interface MarketScenario {
  id: MarketScenarioId;
  title: string;
  summary: string;
  spendRub: number;
  unspentRub: number;
  lossCeilingRub: number;
  remainderRub: number | null;
  remainderLabel: string;
}

export interface MarketForecast {
  marketplace: Marketplace;
  horizonWeeks: number;
  outcome: "remainder";
  remainderRub: number | null;
  missing: readonly string[];
  scenarios: MarketScenario[];
  warnings: string[];
}

const SKU_FIELDS = [
  ["priceRub", "цена"],
  ["commissionRub", "комиссия"],
  ["logisticsRub", "логистика"],
  ["costRub", "себестоимость"],
  ["promoRub", "продвижение"],
] as const;

function assertMoney(value: number | undefined, field: string, allowZero: boolean): void {
  if (value === undefined) {
    return;
  }
  if (!Number.isInteger(value) || value < (allowZero ? 0 : 1)) {
    throw new Error(`${field} должен быть целым числом ${allowZero ? "≥ 0" : "> 0"}`);
  }
}

function assertMarketBrief(brief: MarketBrief): void {
  if (!MARKETPLACES.includes(brief.marketplace)) {
    throw new Error(`Неизвестная площадка: ${String(brief.marketplace)}`);
  }
  if (!Number.isInteger(brief.monthlyBudgetRub) || brief.monthlyBudgetRub < 0) {
    throw new Error("monthlyBudgetRub должен быть целым числом ≥ 0");
  }
  if (!Number.isInteger(brief.horizonWeeks) || brief.horizonWeeks < 1) {
    throw new Error("horizonWeeks должен быть целым числом ≥ 1");
  }
  const sku = brief.sku;
  if (sku) {
    if (!sku.name.trim()) {
      throw new Error("У товара должно быть имя");
    }
    assertMoney(sku.priceRub, "priceRub", false);
    assertMoney(sku.commissionRub, "commissionRub", true);
    assertMoney(sku.logisticsRub, "logisticsRub", true);
    assertMoney(sku.costRub, "costRub", true);
    assertMoney(sku.promoRub, "promoRub", true);
  }
  for (const week of brief.weekCounts ?? []) {
    assertMoney(week.orders, "orders", true);
    assertMoney(week.commissionRub, "commissionRub", true);
    assertMoney(week.promoRub, "promoRub", true);
  }
}

export function skuMissing(sku: MarketSku | undefined): string[] {
  if (!sku?.name.trim()) {
    return ["товар"];
  }
  return SKU_FIELDS.filter(([key]) => sku[key] === undefined).map(([, label]) => label);
}

export function skuRemainder(sku: MarketSku | undefined): number | null {
  if (skuMissing(sku).length > 0 || !sku) {
    return null;
  }
  return sku.priceRub! - sku.commissionRub! - sku.logisticsRub! - sku.costRub! - sku.promoRub!;
}

function remainderLabel(remainderRub: number | null, missing: readonly string[]): string {
  if (remainderRub === null) {
    return missing.length > 0 ? `Остаток не назван: нет ${missing.join(", ")}.` : "Остаток не назван.";
  }
  return `После названных сумм остаётся ${remainderRub} ₽ с одной продажи. Это факт брифа, не средняя по рынку.`;
}

export function runMarketBrief(brief: MarketBrief): MarketForecast {
  assertMarketBrief(brief);
  const missing = skuMissing(brief.sku);
  const remainderRub = skuRemainder(brief.sku);
  const warnings: string[] = [];
  if (brief.horizonWeeks > MAX_HORIZON_WEEKS) {
    warnings.push(`Демо не обещает исход дальше ${MAX_HORIZON_WEEKS} недель.`);
  }
  if (remainderRub === null) {
    warnings.push("Пустая комиссия, цена или ставка средней по рынку не заполняется.");
  }
  const budget = brief.monthlyBudgetRub;
  const promo = brief.sku?.promoRub ?? 0;
  const scenarios: MarketScenario[] = [
    {
      id: "do_not_promote",
      title: "Продвижение не поднимать",
      summary: "Ставку не трогаем. Потолок потерь 0 ₽. Сначала записываем заказы и названные суммы.",
      spendRub: 0,
      unspentRub: budget,
      lossCeilingRub: 0,
      remainderRub,
      remainderLabel: remainderLabel(remainderRub, missing),
    },
  ];
  if (remainderRub !== null && remainderRub >= 0 && brief.sku?.promoRub !== undefined) {
    scenarios.push({
      id: "keep_promo",
      title: "Оставить текущее продвижение",
      summary: "Оставляем названную ставку. Остаток после названных сумм не уходит в минус.",
      spendRub: promo,
      unspentRub: Math.max(0, budget - promo),
      lossCeilingRub: promo,
      remainderRub,
      remainderLabel: remainderLabel(remainderRub, missing),
    });
  }
  if (remainderRub !== null && remainderRub < 0) {
    scenarios.push({
      id: "cut_promo",
      title: "Урезать продвижение",
      summary: "После названных сумм продажа уже в минусе. Продвижение на этот товар не продолжаем.",
      spendRub: 0,
      unspentRub: budget,
      lossCeilingRub: 0,
      remainderRub,
      remainderLabel: remainderLabel(remainderRub, missing),
    });
  }
  return {
    marketplace: brief.marketplace,
    horizonWeeks: brief.horizonWeeks,
    outcome: "remainder",
    remainderRub,
    missing,
    scenarios,
    warnings,
  };
}
