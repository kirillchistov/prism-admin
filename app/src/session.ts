import { runBrief } from "../../forecast/src/index.ts";
import type { LocalBrief, ScenarioId } from "../../forecast/src/index.ts";
import { SAMPLE_BRIEF } from "./sample.ts";

export const SESSION_KEY = "prismb.brief";

const SCENARIO_IDS: readonly ScenarioId[] = ["do_not_spend", "hold", "test_one_channel", "maps_cabinet"];

export interface SavedBrief {
  brief: LocalBrief;
  scenarioId: ScenarioId | null;
  /** Absent means a brief the owner submitted. Sample keeps the example banner. */
  origin?: "sample" | "brief";
}

export interface ScreenSource {
  brief: LocalBrief;
  scenarioId: ScenarioId | null;
  origin: "sample" | "brief";
}

export function sampleSource(): ScreenSource {
  return { brief: SAMPLE_BRIEF, scenarioId: "test_one_channel", origin: "sample" };
}

export function briefSource(saved: SavedBrief): ScreenSource {
  return { brief: saved.brief, scenarioId: saved.scenarioId, origin: saved.origin === "sample" ? "sample" : "brief" };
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
    return { brief: parsed.brief, scenarioId, origin: parsed.origin === "sample" ? "sample" : "brief" };
  } catch {
    return null;
  }
}
