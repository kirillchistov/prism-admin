import { channelByKey, channelsFor } from "./channels.ts";
import type { LocalBrief, WeekFact } from "./types.ts";
import { CHANNEL_KEYS } from "./types.ts";
import { formatRub } from "./twogis.ts";

export function assertWeekCount(brief: LocalBrief): void {
  const count = brief.weekCount;
  if (!count) {
    return;
  }
  if (count.channel !== undefined && !CHANNEL_KEYS.includes(count.channel)) {
    throw new Error(`Неизвестный канал: ${String(count.channel)}`);
  }
  if (count.spendRub !== undefined && (!Number.isInteger(count.spendRub) || count.spendRub < 0)) {
    throw new Error("Расход за неделю должен быть целым числом ≥ 0");
  }
  if (count.calls !== undefined && (!Number.isInteger(count.calls) || count.calls < 0)) {
    throw new Error("Звонки за неделю должны быть целым числом ≥ 0");
  }
}

export function weekWarning(brief: LocalBrief): string | null {
  const channel = brief.weekCount?.channel;
  if (!channel) {
    return null;
  }
  const allowed = new Set(channelsFor(brief.category).map((item) => item.key));
  if (allowed.has(channel)) {
    return null;
  }
  return `Запись за неделю по каналу «${channelByKey(channel).name}» для этой категории не считается.`;
}

function callsText(calls: number): string {
  return `${calls} звонков`;
}

export function weekFactFrom(brief: LocalBrief): WeekFact | null {
  const count = brief.weekCount;
  if (!count || weekWarning(brief)) {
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

  return { text, evidence: { kind: "fact", source: "brief" } };
}
