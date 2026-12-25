import { runDealBrief, runMarketBrief } from "../../forecast/src/index.ts";
import type { DealBrief, DealScenarioId, MarketBrief, MarketScenarioId, Marketplace } from "../../forecast/src/index.ts";
import type { PictureAnswer, UsefulnessScore } from "./session.ts";

export const MARKET_SESSION_KEY = "prismb.market";
export const DEAL_SESSION_KEY = "prismb.deal";

export interface MarketPicture {
  exportReady?: PictureAnswer;
  commissionKnown?: PictureAnswer;
  promoKnown?: PictureAnswer;
  ordersCounted?: PictureAnswer;
}

export interface DealPicture {
  inquiriesCounted?: PictureAnswer;
  crmReady?: PictureAnswer;
  dealLinkKnown?: PictureAnswer;
}

export interface MarketReady {
  skuCard?: boolean;
  cabinet?: boolean;
  orderLog?: boolean;
}

export interface DealReady {
  form?: boolean;
  manager?: boolean;
  inquiryLog?: boolean;
}

export interface MarketExport {
  text: string;
  marketplace: Marketplace;
}

export interface SavedMarket {
  brief: MarketBrief;
  scenarioId: MarketScenarioId | null;
  origin?: "sample" | "brief";
  picture?: MarketPicture;
  ready?: MarketReady;
  /** Owner paste. The remainder does not read it. */
  exportText?: string;
  /** Pasted cabinet facts. The remainder does not read them. */
  exportTexts?: readonly MarketExport[];
  usefulness?: UsefulnessScore;
}

export interface SavedDeal {
  brief: DealBrief;
  scenarioId: DealScenarioId | null;
  origin?: "sample" | "brief";
  picture?: DealPicture;
  ready?: DealReady;
  /** Owner paste. Deals are not read from it. */
  exportText?: string;
  /** Pasted CRM facts. Deals are not read from them. */
  exportTexts?: readonly string[];
  usefulness?: UsefulnessScore;
}

export interface MarketSource {
  brief: MarketBrief;
  scenarioId: MarketScenarioId | null;
  origin: "sample" | "brief";
  picture?: MarketPicture;
  ready?: MarketReady;
  exportText?: string;
  exportTexts?: readonly MarketExport[];
  usefulness?: UsefulnessScore;
}

export interface DealSource {
  brief: DealBrief;
  scenarioId: DealScenarioId | null;
  origin: "sample" | "brief";
  picture?: DealPicture;
  ready?: DealReady;
  exportText?: string;
  exportTexts?: readonly string[];
  usefulness?: UsefulnessScore;
}

export const SAMPLE_MARKET_BRIEF: MarketBrief = {
  marketplace: "wildberries",
  monthlyBudgetRub: 80_000,
  horizonWeeks: 8,
  sku: {
    name: "Кружка",
    priceRub: 1_000,
    commissionRub: 250,
    logisticsRub: 80,
    costRub: 300,
    promoRub: 200,
  },
};

export const SAMPLE_DEAL_BRIEF: DealBrief = {
  monthlyBudgetRub: 80_000,
  horizonWeeks: 8,
  dealCycleWeeks: 12,
  testSpendRub: 20_000,
};

function pictureAnswer(value: unknown): PictureAnswer | undefined {
  return value === "yes" || value === "no" ? value : undefined;
}

function marketPictureOf(value: unknown): MarketPicture | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const raw = value as Record<string, unknown>;
  const picture: MarketPicture = {};
  const exportReady = pictureAnswer(raw.exportReady);
  const commissionKnown = pictureAnswer(raw.commissionKnown);
  const promoKnown = pictureAnswer(raw.promoKnown);
  const ordersCounted = pictureAnswer(raw.ordersCounted);
  if (exportReady) picture.exportReady = exportReady;
  if (commissionKnown) picture.commissionKnown = commissionKnown;
  if (promoKnown) picture.promoKnown = promoKnown;
  if (ordersCounted) picture.ordersCounted = ordersCounted;
  return Object.keys(picture).length > 0 ? picture : undefined;
}

function dealPictureOf(value: unknown): DealPicture | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const raw = value as Record<string, unknown>;
  const picture: DealPicture = {};
  const inquiriesCounted = pictureAnswer(raw.inquiriesCounted);
  const crmReady = pictureAnswer(raw.crmReady);
  const dealLinkKnown = pictureAnswer(raw.dealLinkKnown);
  if (inquiriesCounted) picture.inquiriesCounted = inquiriesCounted;
  if (crmReady) picture.crmReady = crmReady;
  if (dealLinkKnown) picture.dealLinkKnown = dealLinkKnown;
  return Object.keys(picture).length > 0 ? picture : undefined;
}

function marketReadyOf(value: unknown): MarketReady | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const raw = value as Record<string, unknown>;
  const ready: MarketReady = {};
  if (raw.skuCard === true) ready.skuCard = true;
  if (raw.cabinet === true) ready.cabinet = true;
  if (raw.orderLog === true) ready.orderLog = true;
  return Object.keys(ready).length > 0 ? ready : undefined;
}

function usefulnessOf(value: unknown): UsefulnessScore | undefined {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 ? value : undefined;
}

function textsOf(value: unknown, fallback: string): string[] {
  const items: string[] = [];
  if (Array.isArray(value)) {
    for (const item of value) {
      const text = typeof item === "string" ? item.trim() : "";
      if (text) {
        items.push(text);
      }
    }
  }
  if (items.length === 0 && fallback) {
    items.push(fallback);
  }
  return items;
}

function marketExportsOf(value: unknown, fallbackText: string, marketplace: Marketplace): MarketExport[] {
  const items: MarketExport[] = [];
  if (Array.isArray(value)) {
    for (const item of value) {
      if (!item || typeof item !== "object") {
        continue;
      }
      const raw = item as Record<string, unknown>;
      const text = typeof raw.text === "string" ? raw.text.trim() : "";
      const place = raw.marketplace === "wildberries" || raw.marketplace === "ozon" || raw.marketplace === "yandex_market" ? raw.marketplace : marketplace;
      if (text) {
        items.push({ text, marketplace: place });
      }
    }
  }
  if (items.length === 0 && fallbackText) {
    items.push({ text: fallbackText, marketplace });
  }
  return items;
}

function dealReadyOf(value: unknown): DealReady | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const raw = value as Record<string, unknown>;
  const ready: DealReady = {};
  if (raw.form === true) ready.form = true;
  if (raw.manager === true) ready.manager = true;
  if (raw.inquiryLog === true) ready.inquiryLog = true;
  return Object.keys(ready).length > 0 ? ready : undefined;
}

export function sampleMarketSource(): MarketSource {
  return { brief: SAMPLE_MARKET_BRIEF, scenarioId: "keep_promo", origin: "sample" };
}

export function sampleDealSource(): DealSource {
  return { brief: SAMPLE_DEAL_BRIEF, scenarioId: "test_one_channel", origin: "sample" };
}

export function marketSource(saved: SavedMarket): MarketSource {
  const source: MarketSource = {
    brief: saved.brief,
    scenarioId: saved.scenarioId,
    origin: saved.origin === "sample" ? "sample" : "brief",
  };
  if (saved.picture) source.picture = saved.picture;
  if (saved.ready) source.ready = saved.ready;
  if (saved.exportText) source.exportText = saved.exportText;
  if (saved.exportTexts?.length) source.exportTexts = saved.exportTexts;
  if (saved.usefulness) source.usefulness = saved.usefulness;
  return source;
}

export function dealSource(saved: SavedDeal): DealSource {
  const source: DealSource = {
    brief: saved.brief,
    scenarioId: saved.scenarioId,
    origin: saved.origin === "sample" ? "sample" : "brief",
  };
  if (saved.picture) source.picture = saved.picture;
  if (saved.ready) source.ready = saved.ready;
  const exportTexts = textsOf(saved.exportTexts, saved.exportText?.trim() ?? "");
  const exportText = exportTexts.at(-1);
  if (exportText) source.exportText = exportText;
  if (exportTexts.length > 0) source.exportTexts = exportTexts;
  if (saved.usefulness) source.usefulness = saved.usefulness;
  return source;
}

export function marketExports(source: MarketSource): readonly MarketExport[] {
  if (source.exportTexts?.length) {
    return source.exportTexts;
  }
  if (source.exportText) {
    return [{ text: source.exportText, marketplace: source.brief.marketplace }];
  }
  return [];
}

export function dealExports(source: DealSource): readonly string[] {
  if (source.exportTexts?.length) {
    return source.exportTexts;
  }
  if (source.exportText) {
    return [source.exportText];
  }
  return [];
}

export function decodeMarket(raw: string | null): SavedMarket | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SavedMarket>;
    if (!parsed.brief) {
      return null;
    }
    const forecast = runMarketBrief(parsed.brief);
    const scenarioId =
      parsed.scenarioId && forecast.scenarios.some((item) => item.id === parsed.scenarioId) ? parsed.scenarioId : null;
    const picture = marketPictureOf(parsed.picture);
    const ready = marketReadyOf(parsed.ready);
    const exportText = typeof parsed.exportText === "string" ? parsed.exportText.trim() : "";
    const exportTexts = marketExportsOf(parsed.exportTexts, exportText, parsed.brief.marketplace);
    const latest = exportTexts.at(-1)?.text ?? exportText;
    const usefulness = usefulnessOf(parsed.usefulness);
    return {
      brief: parsed.brief,
      scenarioId,
      origin: parsed.origin === "sample" ? "sample" : "brief",
      ...(picture ? { picture } : {}),
      ...(ready ? { ready } : {}),
      ...(latest ? { exportText: latest } : {}),
      ...(exportTexts.length > 0 ? { exportTexts } : {}),
      ...(usefulness ? { usefulness } : {}),
    };
  } catch {
    return null;
  }
}

export function decodeDeal(raw: string | null): SavedDeal | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SavedDeal>;
    if (!parsed.brief) {
      return null;
    }
    const forecast = runDealBrief(parsed.brief);
    const scenarioId =
      parsed.scenarioId && forecast.scenarios.some((item) => item.id === parsed.scenarioId) ? parsed.scenarioId : null;
    const picture = dealPictureOf(parsed.picture);
    const ready = dealReadyOf(parsed.ready);
    const exportText = typeof parsed.exportText === "string" ? parsed.exportText.trim() : "";
    const exportTexts = textsOf(parsed.exportTexts, exportText);
    const latest = exportTexts.at(-1) ?? exportText;
    const usefulness = usefulnessOf(parsed.usefulness);
    return {
      brief: parsed.brief,
      scenarioId,
      origin: parsed.origin === "sample" ? "sample" : "brief",
      ...(picture ? { picture } : {}),
      ...(ready ? { ready } : {}),
      ...(latest ? { exportText: latest } : {}),
      ...(exportTexts.length > 0 ? { exportTexts } : {}),
      ...(usefulness ? { usefulness } : {}),
    };
  } catch {
    return null;
  }
}
