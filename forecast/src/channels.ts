import type { ChannelDefinition, ChannelKey, LocalCategory } from "./types.ts";

export const MAX_HORIZON_WEEKS = 12;
export const MIN_READABLE_WEEKS = 4;

export const MEDICAL_AD_WARNING =
  "Тексты для медуслуг этот шаг не готовит: у такой рекламы отдельные ограничения.";

const READABLE_IN_FOUR_WEEKS =
  "Допущение шага 1: ниже этой суммы за 4 недели модель не считает тест читаемым. Это не тариф площадки.";

const ASSUMED_CALL_COST =
  "Допущение шага 1: широкая цена звонка без цитируемого источника. До замены на источник диапазон нельзя показывать как рыночные данные.";

function assumption(reason: string) {
  return { kind: "assumption" as const, reason };
}

export const CHANNELS: readonly ChannelDefinition[] = [
  {
    key: "yandex_maps",
    name: "Яндекс Карты",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 10_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 300, highRub: 1_500, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
  },
  {
    key: "twogis",
    name: "2ГИС",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 10_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 300, highRub: 1_500, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
  },
  {
    key: "vk_ads",
    name: "VK Реклама",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 15_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 400, highRub: 2_500, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
    caution: "VK чаще покупает охват. Цена звонка — самое широкое допущение в таблице.",
  },
  {
    key: "yandex_direct",
    name: "Яндекс Директ",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 20_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 500, highRub: 2_000, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
  },
  {
    key: "avito",
    name: "Авито",
    categories: ["autoservice"],
    minimumReadableSpendRub: 8_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 400, highRub: 1_800, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
  },
];

export function channelsFor(category: LocalCategory): ChannelDefinition[] {
  return CHANNELS.filter((channel) => channel.categories.includes(category));
}

export function channelByKey(key: ChannelKey): ChannelDefinition {
  const channel = CHANNELS.find((item) => item.key === key);
  if (!channel) {
    throw new Error(`Неизвестный канал: ${key}`);
  }
  return channel;
}
