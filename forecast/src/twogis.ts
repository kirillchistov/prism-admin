import type { Evidence } from "./types.ts";

/** Moscow price list, effective 2026-01-01. Package «Лайт Медиа», one branch, per month, VAT included. */
export const TWOGIS_LIGHT_MEDIA_MOSCOW_KOPECKS = {
  1: 1_833_000,
  2: 1_680_250,
  3: 1_527_500,
  4: 1_145_625,
  5: 763_750,
} as const;

export const TWOGIS_CITIES = ["moscow"] as const;
export const TWOGIS_PRICE_GROUPS = [1, 2, 3, 4, 5] as const;

export type TwogisCity = (typeof TWOGIS_CITIES)[number];
export type TwogisPriceGroup = (typeof TWOGIS_PRICE_GROUPS)[number];

export interface TwogisPlace {
  city: TwogisCity;
  priceGroup: TwogisPriceGroup;
}

export function lightMediaMoscowRub(group: TwogisPriceGroup): number {
  return TWOGIS_LIGHT_MEDIA_MOSCOW_KOPECKS[group] / 100;
}

export const TWOGIS_ROW_EVIDENCE: Evidence = { kind: "benchmark", sourceId: "twogisPriceList" };

export function formatRub(amount: number): string {
  const [whole, fraction] = amount.toFixed(2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return fraction === "00" ? `${grouped} ₽` : `${grouped},${fraction} ₽`;
}

export function twogisRowNote(group: TwogisPriceGroup): string {
  return `Пакет «Лайт Медиа», Москва, ценовая группа ${group}, 1 филиал в месяц, с НДС: ${formatRub(lightMediaMoscowRub(group))}. Прайс-лист не является офертой. Сеть из нескольких точек этой строкой не умножается. Цена звонка остаётся допущением.`;
}
