import type { ChannelDefinition, ChannelKey, LocalCategory } from "./types.ts";

export const MAX_HORIZON_WEEKS = 12;
export const MIN_READABLE_WEEKS = 4;

export const MEDICAL_AD_WARNING =
  "Тексты для медуслуг этот шаг не готовит: у такой рекламы отдельные ограничения.";

const READABLE_IN_FOUR_WEEKS =
  "Допущение шага 1: ниже этой суммы за 4 недели модель не считает тест читаемым. Это не тариф площадки.";

const ASSUMED_CALL_COST =
  "Допущение шага 1: широкая цена звонка без цитируемого источника. Шаг 2 источник цены звонка не нашёл, диапазон нельзя показывать как рыночные данные.";

const MAPS_CITATION = {
  sourceId: "yandexBusinessSubscription",
  blocksTest: true,
  note: "Яндекс Карты не проверяем автоматически: Рекламная подписка продаётся на 90, 180 или 360 дней, стоит от 3 000 ₽ и считается индивидуально. Тариф «Расширенный» тоже на 90, 180 или 360 дней, без опубликованной цены. Ни «от 3 000 ₽», ни порог 10 000 ₽ в тест не подставляются.",
} as const;

const TWOGIS_CITATION = {
  sourceId: "twogisPriceList",
  blocksTest: false,
  note: "Порог 2ГИС остаётся допущением: официальный прайс зависит от города и ценовой группы, а бриф города не спрашивает.",
} as const;

const DIRECT_CITATION = {
  sourceId: "yandexDirectWeeklyBudget",
  blocksTest: false,
  platformMinimumRub: { amount: 300, per: "week" },
  note: "Минимальный недельный бюджет Директа — 300 ₽. Это ограничение стратегии, не читаемый тест. Порог 20 000 ₽ остаётся допущением.",
} as const;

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
    citations: [MAPS_CITATION],
  },
  {
    key: "twogis",
    name: "2ГИС",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 10_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 300, highRub: 1_500, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
    citations: [TWOGIS_CITATION],
  },
  {
    key: "vk_ads",
    name: "VK Реклама",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 15_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 400, highRub: 2_500, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
    citations: [],
    caution: "VK чаще покупает охват. Цена звонка — самое широкое допущение в таблице. Отдельный официальный тариф в шаг 2 не подставлен.",
  },
  {
    key: "yandex_direct",
    name: "Яндекс Директ",
    categories: ["optics", "clinic", "autoservice", "fitness"],
    minimumReadableSpendRub: 20_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 500, highRub: 2_000, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
    citations: [DIRECT_CITATION],
  },
  {
    key: "avito",
    name: "Авито",
    categories: ["autoservice"],
    minimumReadableSpendRub: 8_000,
    readableAfterWeeks: MIN_READABLE_WEEKS,
    costPerCallRub: { lowRub: 400, highRub: 1_800, evidence: assumption(ASSUMED_CALL_COST) },
    minimumSpendReason: READABLE_IN_FOUR_WEEKS,
    citations: [],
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
