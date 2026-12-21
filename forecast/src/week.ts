import { channelByKey, channelsFor } from "./channels.ts";
import type { CallSource, LocalBrief, LocalScenario, WeekCount, WeekDecision, WeekFact, WeekReading } from "./types.ts";
import { CALL_SOURCES, CHANNEL_KEYS } from "./types.ts";
import { formatRub } from "./twogis.ts";

export const CALL_SOURCE_LABELS: Record<CallSource, string> = {
  map: "карта",
  search: "поиск",
  sign: "вывеска",
  repeat: "повторный",
};

/** Oldest first. A list on the brief wins. A single `weekCount` is that same list of one. */
export function weekRecords(brief: LocalBrief): readonly WeekCount[] {
  if (brief.weekCounts && brief.weekCounts.length > 0) {
    return brief.weekCounts;
  }
  return brief.weekCount ? [brief.weekCount] : [];
}

export function assertWeekCount(brief: LocalBrief): void {
  for (const count of weekRecords(brief)) {
    if (count.channel !== undefined && !CHANNEL_KEYS.includes(count.channel)) {
      throw new Error(`Неизвестный канал: ${String(count.channel)}`);
    }
    if (count.spendRub !== undefined && (!Number.isInteger(count.spendRub) || count.spendRub < 0)) {
      throw new Error("Расход за неделю должен быть целым числом ≥ 0");
    }
    if (count.calls !== undefined && (!Number.isInteger(count.calls) || count.calls < 0)) {
      throw new Error("Звонки за неделю должны быть целым числом ≥ 0");
    }
    if (count.planWeek !== undefined && (!Number.isInteger(count.planWeek) || count.planWeek < 1)) {
      throw new Error("Неделя плана — целое число от 1");
    }
    if (count.callSource !== undefined && !CALL_SOURCES.includes(count.callSource)) {
      throw new Error(`Неизвестный источник звонка: ${String(count.callSource)}`);
    }
  }
}

export function weekWarnings(brief: LocalBrief): string[] {
  const allowed = new Set(channelsFor(brief.category).map((item) => item.key));
  const warnings: string[] = [];
  for (const count of weekRecords(brief)) {
    if (count.channel && !allowed.has(count.channel)) {
      warnings.push(`Запись за неделю по каналу «${channelByKey(count.channel).name}» для этой категории не считается.`);
    }
  }
  return warnings;
}

function callsText(calls: number): string {
  return `${calls} звонков`;
}

function countFact(count: WeekCount, allowed: ReadonlySet<string>): Omit<WeekFact, "recordIndex"> | null {
  if (count.channel && !allowed.has(count.channel)) {
    return null;
  }
  const hasSpend = count.spendRub !== undefined;
  const hasCalls = count.calls !== undefined;
  if (!hasSpend && !hasCalls) {
    return null;
  }

  const name = count.channel ? channelByKey(count.channel).name : null;
  const spendText = hasSpend ? formatRub(count.spendRub ?? 0) : null;
  const counted = hasCalls ? callsText(count.calls ?? 0) : null;
  let text: string;
  if (name && spendText && counted) {
    text = `«${name}»: ${spendText} и ${counted} за неделю.`;
  } else if (name && spendText) {
    text = `«${name}»: ${spendText} за неделю. Число звонков не названо.`;
  } else if (name && counted) {
    text = `${counted} за неделю по «${name}». Сумма не названа.`;
  } else if (spendText && counted) {
    text = `${spendText} и ${counted} за неделю. Площадка не названа.`;
  } else if (counted) {
    text = `${counted} за неделю. Площадка не названа.`;
  } else {
    text = `${spendText} за неделю. Площадка не названа.`;
  }

  const named = count.planWeek ? `Неделя ${count.planWeek}. ${text}` : text;
  const sourced = count.callSource ? `${named} Источник: ${CALL_SOURCE_LABELS[count.callSource]}.` : named;
  return {
    text: sourced,
    ...(count.planWeek !== undefined ? { planWeek: count.planWeek } : {}),
    evidence: { kind: "fact", source: "brief" },
  };
}

function withRecords(brief: LocalBrief, rest: readonly WeekCount[]): LocalBrief {
  const next: LocalBrief = { ...brief };
  delete next.weekCount;
  if (rest.length > 0) {
    next.weekCounts = rest;
  } else {
    delete next.weekCounts;
  }
  return next;
}

export function withoutWeek(brief: LocalBrief, recordIndex: number): LocalBrief {
  const records = weekRecords(brief);
  if (!Number.isInteger(recordIndex) || recordIndex < 0 || recordIndex >= records.length) {
    return brief;
  }
  return withRecords(
    brief,
    records.filter((_, index) => index !== recordIndex),
  );
}

export function withoutLastWeek(brief: LocalBrief): LocalBrief {
  return withoutWeek(brief, weekRecords(brief).length - 1);
}

export function weekFactsFrom(brief: LocalBrief): WeekFact[] {
  const allowed = new Set(channelsFor(brief.category).map((item) => item.key));
  return weekRecords(brief).flatMap((count, recordIndex) => {
    const fact = countFact(count, allowed);
    return fact ? [{ ...fact, recordIndex }] : [];
  });
}

export function weekFactFrom(brief: LocalBrief): WeekFact | null {
  return weekFactsFrom(brief)[0] ?? null;
}

const READING_REASON = "Запись читается относительно потолка и диапазона этого сценария. Потолок и диапазон не меняются.";

function shownRange(low: number, high: number): string {
  return low === high ? String(low) : `${low}–${high}`;
}

function spendClause(spendRub: number, ceilingRub: number): string {
  const spend = formatRub(spendRub);
  const ceiling = formatRub(ceilingRub);
  if (spendRub > ceilingRub) {
    return `${spend} выше потолка ${ceiling}.`;
  }
  return `${spend} в пределах потолка ${ceiling}.`;
}

function callsClause(calls: number, scenario: Pick<LocalScenario, "calls">): string {
  const range = scenario.calls;
  if (!range) {
    return "Диапазона для сравнения нет.";
  }
  const shown = shownRange(range.low, range.high);
  if (calls < range.low) {
    return `${calls} звонков ниже диапазона ${shown}.`;
  }
  if (calls > range.high) {
    return `${calls} звонков выше диапазона ${shown}.`;
  }
  return `${calls} звонков внутри диапазона ${shown}.`;
}

export function weekReadings(brief: LocalBrief, scenario: Pick<LocalScenario, "lossCeilingRub" | "calls">): WeekReading[] {
  const allowed = new Set(channelsFor(brief.category).map((item) => item.key));
  const readings: WeekReading[] = [];
  for (const count of weekRecords(brief)) {
    if (count.channel && !allowed.has(count.channel)) {
      continue;
    }
    const parts: string[] = [];
    if (count.spendRub !== undefined) {
      parts.push(spendClause(count.spendRub, scenario.lossCeilingRub));
    }
    if (count.calls !== undefined) {
      parts.push(callsClause(count.calls, scenario));
    }
    if (parts.length === 0) {
      continue;
    }
    readings.push({
      text: parts.join(" "),
      ...(count.spendRub !== undefined ? { spendRub: count.spendRub } : {}),
      ...(count.calls !== undefined ? { calls: count.calls } : {}),
      evidence: { kind: "rule", reason: READING_REASON },
    });
  }
  return readings;
}

const DECISION_REASON = "Решение читает последнюю запись и потолок с диапазоном этого сценария. Потолок и диапазон не меняются.";

function readableWeeks(brief: LocalBrief): WeekCount[] {
  const allowed = new Set(channelsFor(brief.category).map((item) => item.key));
  return weekRecords(brief).filter((count) => {
    if (count.channel && !allowed.has(count.channel)) {
      return false;
    }
    return count.spendRub !== undefined || count.calls !== undefined;
  });
}

function decisionText(count: WeekCount, scenario: Pick<LocalScenario, "id" | "lossCeilingRub" | "calls">): string {
  if (scenario.id === "do_not_spend") {
    if (count.spendRub !== undefined && count.spendRub > 0) {
      return "Записан расход при потолке 0 ₽. Рекламу не запускаем.";
    }
    return "Рекламу не запускаем.";
  }
  if (!scenario.calls) {
    return count.calls !== undefined
      ? "Звонки записаны. Диапазона нет, поэтому проверку по звонкам не продолжаем и не останавливаем."
      : "Диапазона нет, поэтому проверку по звонкам не продолжаем и не останавливаем.";
  }
  const over = count.spendRub !== undefined && count.spendRub > scenario.lossCeilingRub;
  const outside = count.calls !== undefined && (count.calls < scenario.calls.low || count.calls > scenario.calls.high);
  if (over && outside) {
    return "Потолок этого сценария уже пройден. Эта неделя вне допущения. Канал и диапазон остаются.";
  }
  if (over) {
    return "Потолок этого сценария уже пройден.";
  }
  if (outside) {
    return "Эта неделя вне допущения. Канал и диапазон остаются.";
  }
  return "Ту же проверку продолжаем. Потолок и диапазон остаются.";
}

/** Latest readable week only. Earlier weeks stay on their own reading lines. */
export function weekDecision(
  brief: LocalBrief,
  scenario: Pick<LocalScenario, "id" | "lossCeilingRub" | "calls">,
): WeekDecision | null {
  const latest = readableWeeks(brief).at(-1);
  if (!latest) {
    return null;
  }
  return {
    text: decisionText(latest, scenario),
    evidence: { kind: "rule", reason: DECISION_REASON },
  };
}
