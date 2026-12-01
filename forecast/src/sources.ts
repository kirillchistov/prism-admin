export interface CitedSource {
  id: string;
  title: string;
  url: string;
  /** Day the page was read for this step. */
  checkedOn: "2026-12-02";
  supports: string;
}

export const SOURCES = {
  yandexBusinessSubscription: {
    id: "yandexBusinessSubscription",
    title: "Рекламная подписка Яндекс Бизнеса",
    url: "https://business.yandex.ru/subscription/",
    checkedOn: "2026-12-02",
    supports:
      "Срок 90, 180 или 360 дней. Стоимость начинается от 3 000 ₽ и считается индивидуально. Это не прайс Яндекс Карт и не цена звонка.",
  },
  yandexBusinessTariffs: {
    id: "yandexBusinessTariffs",
    title: "Тарифы Яндекс Бизнеса",
    url: "https://yandex.ru/support/business-priority/ru/manage/paid-features/faq",
    checkedOn: "2026-12-02",
    supports:
      "У тарифа «Расширенный» срок 90, 180 или 360 дней. Цена зависит от вида деятельности, места и срока и в справке не опубликована.",
  },
  yandexDirectWeeklyBudget: {
    id: "yandexDirectWeeklyBudget",
    title: "Недельный бюджет Яндекс Директа",
    url: "https://yandex.ru/support/direct/ru/strategies/week-budget",
    checkedOn: "2026-12-02",
    supports:
      "Минимальный недельный бюджет стратегии — 300 ₽. Рекомендация «10 × цена конверсии» не применяется: цены конверсии в источниках нет.",
  },
  twogisPriceList: {
    id: "twogisPriceList",
    title: "Прайс-лист рекламы 2ГИС",
    url: "https://reklama.2gis.ru/pricelist",
    checkedOn: "2026-12-02",
    supports:
      "Москва, пакет «Лайт Медиа», пять ценовых групп, цена за 1 филиал в месяц с НДС. Прайс введён 1 января 2026 и не является офертой. Другие города и пакеты не скопированы.",
  },
} as const satisfies Record<string, CitedSource>;

export type SourceId = keyof typeof SOURCES;

export function sourceById(id: SourceId): CitedSource {
  return SOURCES[id];
}
