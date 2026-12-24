import { runDealBrief, runMarketBrief } from "../../forecast/src/index.ts";
import type { DealBrief, DealScenarioId, MarketBrief, MarketScenarioId } from "../../forecast/src/index.ts";
import type { PictureAnswer } from "./session.ts";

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

export interface SavedMarket {
  brief: MarketBrief;
  scenarioId: MarketScenarioId | null;
  origin?: "sample" | "brief";
  picture?: MarketPicture;
  ready?: MarketReady;
  /** Owner paste. The remainder does not read it. */
  exportText?: string;
}

export interface SavedDeal {
  brief: DealBrief;
  scenarioId: DealScenarioId | null;
  origin?: "sample" | "brief";
  picture?: DealPicture;
  ready?: DealReady;
  /** Owner paste. Deals are not read from it. */
  exportText?: string;
}

export interface MarketSource {
  brief: MarketBrief;
  scenarioId: MarketScenarioId | null;
  origin: "sample" | "brief";
  picture?: MarketPicture;
  ready?: MarketReady;
  exportText?: string;
}

export interface DealSource {
  brief: DealBrief;
  scenarioId: DealScenarioId | null;
  origin: "sample" | "brief";
  picture?: DealPicture;
  ready?: DealReady;
  exportText?: string;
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
  if (saved.exportText) source.exportText = saved.exportText;
  return source;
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
    return {
      brief: parsed.brief,
      scenarioId,
      origin: parsed.origin === "sample" ? "sample" : "brief",
      ...(picture ? { picture } : {}),
      ...(ready ? { ready } : {}),
      ...(exportText ? { exportText } : {}),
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
    return {
      brief: parsed.brief,
      scenarioId,
      origin: parsed.origin === "sample" ? "sample" : "brief",
      ...(picture ? { picture } : {}),
      ...(ready ? { ready } : {}),
      ...(exportText ? { exportText } : {}),
    };
  } catch {
    return null;
  }
}
