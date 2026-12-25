export const FUNNEL_KEY = "prismb.funnel";

export interface FunnelEvent {
  scenarioBuiltAt: number;
}

export function decodeFunnel(raw: string | null): FunnelEvent | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<FunnelEvent>;
    if (!Number.isInteger(parsed.scenarioBuiltAt) || (parsed.scenarioBuiltAt ?? 0) < 1) {
      return null;
    }
    return { scenarioBuiltAt: parsed.scenarioBuiltAt as number };
  } catch {
    return null;
  }
}

export function scenarioBuiltEvent(now: number, previous: FunnelEvent | null): FunnelEvent {
  return previous ?? { scenarioBuiltAt: now };
}
