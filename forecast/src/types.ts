import type { SourceId } from "./sources.ts";
import type { TwogisPlace } from "./twogis.ts";

export const LOCAL_CATEGORIES = ["optics", "clinic", "autoservice", "fitness"] as const;
export type LocalCategory = (typeof LOCAL_CATEGORIES)[number];

export const CHANNEL_KEYS = ["yandex_maps", "twogis", "vk_ads", "yandex_direct", "avito"] as const;
export type ChannelKey = (typeof CHANNEL_KEYS)[number];

/** Where the owner said a counted call came from. Not a channel and not a brief question. */
export const CALL_SOURCES = ["map", "search", "sign", "repeat"] as const;
export type CallSource = (typeof CALL_SOURCES)[number];

export type Evidence =
  | { kind: "fact"; source: "brief" }
  | { kind: "assumption"; reason: string }
  | { kind: "benchmark"; sourceId: SourceId };

export interface ChannelCitation {
  sourceId: SourceId;
  note: string;
  /** A cited constraint that forbids using this channel as an automatic test. */
  blocksTest: boolean;
  /** Platform floor. It is not the readable-test spend. */
  platformMinimumRub?: { amount: number; per: "week" | "month" };
}

export interface MoneyRange {
  lowRub: number;
  highRub: number;
  evidence: Evidence;
}

export interface ChannelDefinition {
  key: ChannelKey;
  name: string;
  categories: readonly LocalCategory[];
  /** Below this monthly spend the model refuses to call a test readable. Assumption, not a rate card. */
  minimumReadableSpendRub: number;
  readableAfterWeeks: number;
  costPerCallRub: MoneyRange;
  minimumSpendReason: string;
  citations: readonly ChannelCitation[];
  caution?: string;
}

export interface CurrentChannelFact {
  channel: ChannelKey;
  monthlySpendRub: number;
  /** Set only when the owner counted calls. Zero is a fact. Omit when the count is unknown. */
  callsPerMonth?: number;
}

/** One counted week from the sheet. It does not replace the monthly spend or the call range. */
export interface WeekCount {
  channel?: ChannelKey;
  /** Whole rubles for that week. Omit when the owner left the field empty. Zero is a fact. */
  spendRub?: number;
  /** Whole calls for that week. Omit when the owner left the field empty. Zero is a fact. */
  calls?: number;
  /** Plan week the owner named. Omit when they left the choice blank. It does not change the ceiling or the range. */
  planWeek?: number;
  /** Call source the owner named. Omit when they left the choice blank. It does not enter the calculation. */
  callSource?: CallSource;
}

export interface WeekFact {
  text: string;
  /** Index in the brief's week list. A later record keeps its own index when an earlier one is removed. */
  recordIndex: number;
  /** Plan week the owner named. Omitted when they left the choice blank. */
  planWeek?: number;
  evidence: { kind: "fact"; source: "brief" };
}

/** Places one counted week against the ceiling and the call range that scenario already shows. */
export interface WeekReading {
  text: string;
  /** Present when the owner named a spend. Omitted when that field was empty. */
  spendRub?: number;
  /** Present when the owner named a call count. Omitted when that field was empty. */
  calls?: number;
  evidence: { kind: "rule"; reason: string };
}

/** One sentence for the latest counted week. It does not change the ceiling or the range. */
export interface WeekDecision {
  text: string;
  evidence: { kind: "rule"; reason: string };
}

export const MAPS_TERM_DAYS = [90, 180, 360] as const;
export type MapsTermDays = (typeof MAPS_TERM_DAYS)[number];

/** Amount the Yandex Business cabinet asks to pay for the whole term. Not a monthly rate. */
export interface MapsCabinetQuote {
  priceRub: number;
  termDays: MapsTermDays;
}

export interface LocalBrief {
  category: LocalCategory;
  monthlyBudgetRub: number;
  horizonWeeks: number;
  currentChannels?: readonly CurrentChannelFact[];
  mapsCabinet?: MapsCabinetQuote;
  /** When set, the 2GIS test spend is the cited Moscow «Лайт Медиа» row instead of the assumption. */
  twogis?: TwogisPlace;
  /** Counted week. Not one of the six brief questions and not a monthly rate. */
  weekCount?: WeekCount;
  /** Counted weeks, oldest first. A later record does not erase an earlier one. */
  weekCounts?: readonly WeekCount[];
}

export interface CallRange {
  low: number;
  high: number;
  evidence: Evidence;
  /** UI must show this string. A bare number hides whether the range is a fact or an assumption. */
  label: string;
}

export interface ScenarioLine {
  channel: ChannelKey;
  name: string;
  spendRub: number;
  calls: CallRange | null;
  evidence: Evidence;
}

export type ScenarioId = "do_not_spend" | "hold" | "test_one_channel" | "maps_cabinet";

export interface LocalScenario {
  id: ScenarioId;
  title: string;
  summary: string;
  spendRub: number;
  unspentRub: number;
  lossCeilingRub: number;
  calls: CallRange | null;
  lines: ScenarioLine[];
  warnings: string[];
  /** One line per counted week, in the same order as `weekFacts`. */
  weekReadings: readonly WeekReading[];
  /** Latest counted week, or null when the sheet is empty. */
  weekDecision: WeekDecision | null;
}

export interface LocalForecast {
  category: LocalCategory;
  horizonWeeks: number;
  outcome: "calls";
  scenarios: LocalScenario[];
  /** First counted week, when one exists. The full list is `weekFacts`. */
  weekFact: WeekFact | null;
  weekFacts: readonly WeekFact[];
}
