import { MAX_HORIZON_WEEKS } from "./channels.ts";
import { formatRub } from "./twogis.ts";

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

export interface MarketOtherPlace {
  marketplace: Marketplace;
  sku: MarketSku;
}

export interface MarketBrief {
  marketplace: Marketplace;
  monthlyBudgetRub: number;
  horizonWeeks: number;
  sku?: MarketSku;
  moreSkus?: readonly MarketSku[];
  ownSite?: MarketSku;
  otherPlace?: MarketOtherPlace;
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
  const assertSku = (sku: MarketSku | undefined, emptyName: string) => {
    if (!sku) {
      return;
    }
    if (!sku.name.trim()) {
      throw new Error(emptyName);
    }
    assertMoney(sku.priceRub, "priceRub", false);
    assertMoney(sku.commissionRub, "commissionRub", true);
    assertMoney(sku.logisticsRub, "logisticsRub", true);
    assertMoney(sku.costRub, "costRub", true);
    assertMoney(sku.promoRub, "promoRub", true);
  };
  assertSku(brief.sku, "У товара должно быть имя");
  for (const sku of brief.moreSkus ?? []) {
    assertSku(sku, "У товара должно быть имя");
  }
  assertSku(brief.ownSite, "У своего сайта должно быть имя");
  if (brief.otherPlace) {
    if (!MARKETPLACES.includes(brief.otherPlace.marketplace)) {
      throw new Error(`Неизвестная площадка: ${String(brief.otherPlace.marketplace)}`);
    }
    assertSku(brief.otherPlace.sku, "У товара должно быть имя");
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

export interface MarketWeekFact {
  text: string;
}

export interface MarketWeekReading {
  text: string;
}

export interface MarketWeekDecision {
  text: string;
}

function weekHasFact(week: MarketWeek): boolean {
  return week.orders !== undefined || week.commissionRub !== undefined || week.promoRub !== undefined;
}

function weekFactText(week: MarketWeek): string {
  const orders = week.orders === undefined ? "заказы не названы" : `заказы: ${week.orders}`;
  const commission = week.commissionRub === undefined ? "комиссия не названа" : `комиссия ${formatRub(week.commissionRub)}`;
  const promo = week.promoRub === undefined ? "продвижение не названо" : `продвижение ${formatRub(week.promoRub)}`;
  return `За неделю: ${orders}, ${commission}, ${promo}.`;
}

export function marketWeekFacts(brief: MarketBrief): MarketWeekFact[] {
  return (brief.weekCounts ?? []).flatMap((week) => (weekHasFact(week) ? [{ text: weekFactText(week) }] : []));
}

export function marketWeekReadings(brief: MarketBrief): MarketWeekReading[] {
  const namedPromo = brief.sku?.promoRub;
  const remainderRub = skuRemainder(brief.sku);
  return (brief.weekCounts ?? []).flatMap((week) => {
    if (!weekHasFact(week)) {
      return [];
    }
    const promo =
      namedPromo === undefined
        ? "Продвижение с продажи не названо."
        : `Названное продвижение с продажи ${formatRub(namedPromo)}.`;
    const remainder =
      remainderRub === null
        ? "Остаток не назван. Среднюю комиссию не подставляем."
        : `Остаток с продажи остаётся ${formatRub(remainderRub)}.`;
    return [{ text: `${promo} ${remainder} Запись недели остаток и новый прогноз прибыли не считает.` }];
  });
}

export function marketWeekDecision(brief: MarketBrief, scenarioId: MarketScenarioId): MarketWeekDecision | null {
  const latest = [...(brief.weekCounts ?? [])].reverse().find(weekHasFact);
  if (!latest) {
    return null;
  }
  if (skuRemainder(brief.sku) === null) {
    return { text: "Остаток не назван. Среднюю комиссию не подставляем." };
  }
  if (scenarioId === "cut_promo") {
    return { text: "Продвижение на этот товар не продолжаем. Остаток с продажи запись не двигает." };
  }
  if (scenarioId === "keep_promo") {
    return { text: "Названную ставку оставляем. Остаток с продажи запись не двигает." };
  }
  return { text: "Продвижение не поднимаем. Остаток с продажи запись не двигает." };
}

export function marketProducts(brief: MarketBrief): MarketSku[] {
  return [brief.sku, ...(brief.moreSkus ?? [])].filter((sku): sku is MarketSku => Boolean(sku?.name.trim()));
}

export function marketSiteCompare(brief: MarketBrief): string {
  const marketplace = skuRemainder(brief.sku);
  const site = skuRemainder(brief.ownSite);
  if (marketplace === null || site === null) {
    return "Сравнение со своим сайтом появляется, только когда все пять сумм названы и у товара, и у сайта.";
  }
  return `Площадка оставляет ${formatRub(marketplace)} с продажи. Свой сайт оставляет ${formatRub(site)}. Это названные суммы, не средние по рынку.`;
}

export function marketSkuMove(sku: MarketSku | undefined): { id: MarketScenarioId; title: string; remainderRub: number | null } {
  const remainderRub = skuRemainder(sku);
  if (remainderRub === null) {
    return { id: "do_not_promote", title: "Продвижение не поднимать", remainderRub };
  }
  if (remainderRub < 0) {
    return { id: "cut_promo", title: "Урезать продвижение", remainderRub };
  }
  return { id: "keep_promo", title: "Оставить текущее продвижение", remainderRub };
}

export function marketOtherCompare(brief: MarketBrief): string {
  const first = skuRemainder(brief.sku);
  const other = skuRemainder(brief.otherPlace?.sku);
  if (first === null || other === null || !brief.otherPlace) {
    return "Сравнение со второй площадкой появляется, только когда все пять сумм названы и у товара, и у второй площадки.";
  }
  return `${MARKETPLACE_LABELS[brief.marketplace]} оставляет ${formatRub(first)} с продажи. ${MARKETPLACE_LABELS[brief.otherPlace.marketplace]} оставляет ${formatRub(other)}. Это названные суммы, не средние по рынку.`;
}

export function withoutMarketWeek(brief: MarketBrief, recordIndex: number): MarketBrief {
  const records = brief.weekCounts ?? [];
  if (!Number.isInteger(recordIndex) || recordIndex < 0 || recordIndex >= records.length) {
    return brief;
  }
  const next: MarketBrief = { ...brief };
  const rest = records.filter((_, index) => index !== recordIndex);
  if (rest.length > 0) {
    next.weekCounts = rest;
  } else {
    delete next.weekCounts;
  }
  return next;
}
