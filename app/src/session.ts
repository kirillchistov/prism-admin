import { runBrief } from "../../forecast/src/index.ts";
import type { LocalBrief, ScenarioId } from "../../forecast/src/index.ts";
import { SAMPLE_BRIEF } from "./sample.ts";

export const SESSION_KEY = "prismb.brief";

const SCENARIO_IDS: readonly ScenarioId[] = ["do_not_spend", "hold", "test_one_channel", "maps_cabinet"];

export type UsefulnessScore = 1 | 2 | 3 | 4 | 5;

export interface SavedBrief {
  brief: LocalBrief;
  scenarioId: ScenarioId | null;
  /** Absent means a brief the owner submitted. Sample keeps the example banner. */
  origin?: "sample" | "brief";
  /** Owner paste. The forecast does not read it. */
  exportText?: string;
  /** Owner's score after the plan. The forecast does not read it. */
  usefulness?: UsefulnessScore;
}

export interface ScreenSource {
  brief: LocalBrief;
  scenarioId: ScenarioId | null;
  origin: "sample" | "brief";
  exportText?: string;
  usefulness?: UsefulnessScore;
}

function usefulnessOf(value: unknown): UsefulnessScore | undefined {
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) {
    return value;
  }
  return undefined;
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
    return {
      brief: parsed.brief,
      scenarioId,
      origin: parsed.origin === "sample" ? "sample" : "brief",
      ...(typeof parsed.exportText === "string" && parsed.exportText.trim() ? { exportText: parsed.exportText.trim() } : {}),
      ...(usefulness ? { usefulness } : {}),
    };
  } catch {
    return null;
  }
}
