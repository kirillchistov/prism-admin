import { channelsFor } from "../../forecast/src/index.ts";
import { CALL_SOURCES } from "../../forecast/src/index.ts";
import type {
  CallSource,
  ChannelKey,
  CurrentChannelFact,
  LocalBrief,
  LocalCategory,
  MapsTermDays,
  TwogisPriceGroup,
  WeekCount,
} from "../../forecast/src/index.ts";

export interface BriefFormValues {
  category: string;
  monthlyBudgetRub: string;
  horizonWeeks: string;
  city?: string;
  priceGroup: string;
  currentChannel: string;
  currentSpendRub: string;
  currentCalls: string;
  cabinetPriceRub: string;
  cabinetTermDays: string;
}

function blank(value: string): boolean {
  return value.trim() === "";
}

export function channelChoices(category: LocalCategory): { key: ChannelKey; name: string }[] {
  return channelsFor(category).map((channel) => ({ key: channel.key, name: channel.name }));
}

export function briefFromForm(values: BriefFormValues): LocalBrief {
  const brief: LocalBrief = {
    category: values.category as LocalCategory,
    monthlyBudgetRub: Number(values.monthlyBudgetRub),
    horizonWeeks: Number(values.horizonWeeks),
  };

  const city = (values.city ?? "").trim();
  if (city !== "" && city !== "moscow") {
    throw new Error("Прайс 2ГИС в ядре есть только для Москвы. Другой город числом не заполняется.");
  }
  if (!blank(values.priceGroup)) {
    brief.twogis = { city: "moscow", priceGroup: Number(values.priceGroup) as TwogisPriceGroup };
  }

  const channel = values.currentChannel.trim();
  const spend = values.currentSpendRub.trim();
  const calls = values.currentCalls.trim();
  if (channel !== "" || spend !== "" || calls !== "") {
    if (channel === "" || spend === "") {
      throw new Error("Для текущего расхода нужны канал и сумма. Звонки можно не указывать.");
    }
    const fact: CurrentChannelFact = {
      channel: channel as ChannelKey,
      monthlySpendRub: Number(spend),
    };
    if (calls !== "") {
      fact.callsPerMonth = Number(calls);
    }
    brief.currentChannels = [fact];
  }

  const price = values.cabinetPriceRub.trim();
  const term = values.cabinetTermDays.trim();
  if (price !== "" || term !== "") {
    if (price === "" || term === "") {
      throw new Error("Для кабинета нужны сумма за весь срок и срок: 90, 180 или 360 дней.");
    }
    brief.mapsCabinet = {
      priceRub: Number(price),
      termDays: Number(term) as MapsTermDays,
    };
  }

  return brief;
}

/** Blank spend and blank calls stay blank. A typed zero is a fact. A blank call source stays unnamed. A blank plan week stays unnamed. */
export function weekCountFromFields(fields: {
  channel: string;
  spend: string;
  calls: string;
  planWeek?: string;
  callSource?: string;
}): WeekCount | undefined {
  const channel = fields.channel.trim();
  const spend = fields.spend.trim();
  const calls = fields.calls.trim();
  const planWeek = (fields.planWeek ?? "").trim();
  const callSource = (fields.callSource ?? "").trim();
  if (spend === "" && calls === "") {
    return undefined;
  }
  if (planWeek !== "" && !/^[1-9]\d*$/.test(planWeek)) {
    throw new Error("Неделя плана — целое число от 1.");
  }
  if (spend !== "" && !/^\d+$/.test(spend)) {
    throw new Error("Расход за неделю — целое число рублей.");
  }
  if (calls !== "" && !/^\d+$/.test(calls)) {
    throw new Error("Звонки за неделю — целое число.");
  }
  if (callSource !== "" && !CALL_SOURCES.includes(callSource as CallSource)) {
    throw new Error("Источник звонка: карта, поиск, вывеска или повторный.");
  }
  const count: WeekCount = {};
  if (channel !== "") {
    count.channel = channel as ChannelKey;
  }
  if (spend !== "") {
    count.spendRub = Number(spend);
  }
  if (calls !== "") {
    count.calls = Number(calls);
  }
  if (planWeek !== "") {
    count.planWeek = Number(planWeek);
  }
  if (callSource !== "") {
    count.callSource = callSource as CallSource;
  }
  return count;
}
