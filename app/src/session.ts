import { runBrief } from "../../forecast/src/index.ts";
import type { LocalBrief, ScenarioId } from "../../forecast/src/index.ts";
import { SAMPLE_BRIEF } from "./sample.ts";

export const SESSION_KEY = "prismb.brief";

const SCENARIO_IDS: readonly ScenarioId[] = ["do_not_spend", "hold", "test_one_channel", "maps_cabinet"];

export type UsefulnessScore = 1 | 2 | 3 | 4 | 5;
export type PictureAnswer = "yes" | "no";

export interface SituationPicture {
  maps?: PictureAnswer;
  search?: PictureAnswer;
  ads?: PictureAnswer;
  callsCounted?: PictureAnswer;
}

export interface ReadyCheck {
  card?: boolean;
  phone?: boolean;
  callLog?: boolean;
}

export interface NeighborCard {
  name: string;
  siteUrl?: string;
}

export interface SavedBrief {
  brief: LocalBrief;
  scenarioId: ScenarioId | null;
  /** Absent means a brief the owner submitted. Sample keeps the example banner. */
  origin?: "sample" | "brief";
  /** Owner paste. The forecast does not read it. */
  exportText?: string;
  /** Owner's score after the plan. The forecast does not read it. */
  usefulness?: UsefulnessScore;
  /** Site or card address. Stored, not fetched. */
  siteUrl?: string;
  /** Owner answers about the current picture. Empty stays empty. */
  picture?: SituationPicture;
  /** Readiness ticks before launch. The forecast does not read them. */
  ready?: ReadyCheck;
  /** Neighbors the owner named. No bids and no budgets. */
  neighbors?: NeighborCard[];
}

export interface ScreenSource {
  brief: LocalBrief;
  scenarioId: ScenarioId | null;
  origin: "sample" | "brief";
  exportText?: string;
  usefulness?: UsefulnessScore;
  siteUrl?: string;
  picture?: SituationPicture;
  ready?: ReadyCheck;
  neighbors?: NeighborCard[];
}

function usefulnessOf(value: unknown): UsefulnessScore | undefined {
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) {
    return value;
  }
  return undefined;
}

function pictureAnswer(value: unknown): PictureAnswer | undefined {
  return value === "yes" || value === "no" ? value : undefined;
}

function pictureOf(value: unknown): SituationPicture | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const raw = value as Record<string, unknown>;
  const picture: SituationPicture = {};
  const maps = pictureAnswer(raw.maps);
  const search = pictureAnswer(raw.search);
  const ads = pictureAnswer(raw.ads);
  const callsCounted = pictureAnswer(raw.callsCounted);
  if (maps) {
    picture.maps = maps;
  }
  if (search) {
    picture.search = search;
  }
  if (ads) {
    picture.ads = ads;
  }
  if (callsCounted) {
    picture.callsCounted = callsCounted;
  }
  return Object.keys(picture).length > 0 ? picture : undefined;
}

function neighborsOf(value: unknown): NeighborCard[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const cards: NeighborCard[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const raw = item as Record<string, unknown>;
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (!name) {
      continue;
    }
    const siteUrl = typeof raw.siteUrl === "string" ? raw.siteUrl.trim() : "";
    cards.push(siteUrl ? { name, siteUrl } : { name });
    if (cards.length === 3) {
      break;
    }
  }
  return cards.length > 0 ? cards : undefined;
}

function readyOf(value: unknown): ReadyCheck | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const raw = value as Record<string, unknown>;
  const ready: ReadyCheck = {};
  if (raw.card === true) {
    ready.card = true;
  }
  if (raw.phone === true) {
    ready.phone = true;
  }
  if (raw.callLog === true) {
    ready.callLog = true;
  }
  return Object.keys(ready).length > 0 ? ready : undefined;
}

export function sampleSource(): ScreenSource {
  return { brief: SAMPLE_BRIEF, scenarioId: "test_one_channel", origin: "sample" };
}

export function briefSource(saved: SavedBrief): ScreenSource {
  const source: ScreenSource = {
    brief: saved.brief,
    scenarioId: saved.scenarioId,
    origin: saved.origin === "sample" ? "sample" : "brief",
  };
  const exportText = saved.exportText?.trim();
  if (exportText) {
    source.exportText = exportText;
  }
  if (saved.usefulness) {
    source.usefulness = saved.usefulness;
  }
  const siteUrl = saved.siteUrl?.trim();
  if (siteUrl) {
    source.siteUrl = siteUrl;
  }
  if (saved.picture) {
    source.picture = saved.picture;
  }
  if (saved.ready) {
    source.ready = saved.ready;
  }
  if (saved.neighbors) {
    source.neighbors = saved.neighbors;
  }
  return source;
}

export function encodeSession(saved: SavedBrief): string {
  return JSON.stringify(saved);
}

export function decodeSession(raw: string | null): SavedBrief | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<SavedBrief>;
    if (!parsed.brief) {
      return null;
    }
    const forecast = runBrief(parsed.brief);
    const scenarioId =
      parsed.scenarioId && SCENARIO_IDS.includes(parsed.scenarioId) && forecast.scenarios.some((item) => item.id === parsed.scenarioId)
        ? parsed.scenarioId
        : null;
    const usefulness = usefulnessOf(parsed.usefulness);
    const picture = pictureOf(parsed.picture);
    const ready = readyOf(parsed.ready);
    const neighbors = neighborsOf(parsed.neighbors);
    const siteUrl = typeof parsed.siteUrl === "string" ? parsed.siteUrl.trim() : "";
    return {
      brief: parsed.brief,
      scenarioId,
      origin: parsed.origin === "sample" ? "sample" : "brief",
      ...(typeof parsed.exportText === "string" && parsed.exportText.trim() ? { exportText: parsed.exportText.trim() } : {}),
      ...(usefulness ? { usefulness } : {}),
      ...(siteUrl ? { siteUrl } : {}),
      ...(picture ? { picture } : {}),
      ...(ready ? { ready } : {}),
      ...(neighbors ? { neighbors } : {}),
    };
  } catch {
    return null;
  }
}
