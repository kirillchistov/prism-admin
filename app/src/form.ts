import { channelsFor } from "../../forecast/src/index.ts";
import type {
  ChannelKey,
  CurrentChannelFact,
  LocalBrief,
  LocalCategory,
  MapsTermDays,
  TwogisPriceGroup,
} from "../../forecast/src/index.ts";

export interface BriefFormValues {
  category: string;
  monthlyBudgetRub: string;
  horizonWeeks: string;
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
