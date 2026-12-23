import { CATEGORY_LABELS, channelsFor, formatRub, measureFor, runBrief } from "../../forecast/src/index.ts";
import type { LocalForecast, LocalScenario, ScenarioId } from "../../forecast/src/index.ts";
import type { NeighborCard, PictureAnswer, ScreenSource } from "./session.ts";

export const CORRIDOR_STEPS = [
  { path: "/start", id: "start", label: "Кто вы" },
  { path: "/now", id: "now", label: "Что сейчас" },
  { path: "/moves", id: "moves", label: "Ход" },
  { path: "/plan", id: "plan", label: "План" },
  { path: "/week", id: "week", label: "Неделя" },
] as const;

export type CorridorId = (typeof CORRIDOR_STEPS)[number]["id"];

export interface OwnerMove {
  key: "careful" | "usual" | "bolder";
  title: string;
  scenarioId: ScenarioId | null;
  available: boolean;
  spendRub: number | null;
  unspentRub: number | null;
  ceilingRub: number | null;
  callsLabel: string;
  note: string;
}

export function pictureLabel(value: PictureAnswer | undefined): string {
  if (value === "yes") {
    return "да";
  }
  if (value === "no") {
    return "нет";
  }
  return "не названо";
}

export function neighborPlaces(source: ScreenSource): string[] {
  return channelsFor(source.brief.category)
    .slice(0, 3)
    .map((channel) => channel.name);
}

export function neighborCardNote(card: NeighborCard): string {
  const reading = readAddress(card.siteUrl);
  if (!reading) {
    return "Адрес не назван. Страницу мы не открывали.";
  }
  return reading.note;
}

export function whyLine(source: ScreenSource): string {
  const label = CATEGORY_LABELS[source.brief.category].toLowerCase();
  if (source.picture?.ads === "yes") {
    return `Реклама у точек «${label}» уже идёт, а какие звонки она принесла — не видно. В этом месяце решаем, куда отдать бюджет и сколько можно потерять.`;
  }
  if (source.picture?.ads === "no") {
    return `Реклама у точек «${label}» сейчас не идёт. В этом месяце решаем, запускать ли проверку и какой потолок потерь оставить.`;
  }
  return `Для точек «${label}» в этом месяце закрываем один вопрос: куда отдать бюджет и сколько можно потерять.`;
}

function scenarioOf(forecast: LocalForecast, id: ScenarioId): LocalScenario | undefined {
  return forecast.scenarios.find((item) => item.id === id);
}

function callsText(scenario: LocalScenario | undefined): string {
  if (!scenario?.calls) {
    return "звонки не считаем";
  }
  return scenario.calls.low === scenario.calls.high
    ? `${scenario.calls.low} звонков`
    : `${scenario.calls.low}–${scenario.calls.high} звонков`;
}

export function ownerMoves(source: ScreenSource): OwnerMove[] {
  const forecast = runBrief(source.brief);
  const careful = scenarioOf(forecast, "do_not_spend");
  const usual = scenarioOf(forecast, "test_one_channel");
  const hold = scenarioOf(forecast, "hold");
  const cabinet = scenarioOf(forecast, "maps_cabinet");
  const bolder = hold ?? cabinet;

  return [
    {
      key: "careful",
      title: "Осторожно",
      scenarioId: careful?.id ?? "do_not_spend",
      available: Boolean(careful),
      spendRub: careful?.spendRub ?? 0,
      unspentRub: careful?.unspentRub ?? source.brief.monthlyBudgetRub,
      ceilingRub: careful?.lossCeilingRub ?? 0,
      callsLabel: "звонки не считаем",
      note: "Рекламу не запускаем. Потолок потерь — 0 ₽. Сначала записываем, откуда приходят звонки.",
    },
    {
      key: "usual",
      title: "Обычно",
      scenarioId: usual?.id ?? null,
      available: Boolean(usual),
      spendRub: usual?.spendRub ?? null,
      unspentRub: usual?.unspentRub ?? null,
      ceilingRub: usual?.lossCeilingRub ?? null,
      callsLabel: callsText(usual),
      note: usual
        ? `Проверка одного канала на ${formatRub(usual.spendRub)}. Верх диапазона — сколько звонков можно ждать, если неделя удачная. Это не выручка.`
        : "Читаемой проверки на этом бюджете и сроке нет. Большую сумму сюда не подставляем.",
    },
    {
      key: "bolder",
      title: "Смелее",
      scenarioId: bolder?.id ?? null,
      available: Boolean(bolder),
      spendRub: bolder?.spendRub ?? null,
      unspentRub: bolder?.unspentRub ?? null,
      ceilingRub: bolder?.lossCeilingRub ?? null,
      callsLabel: callsText(bolder),
      note: hold
        ? "Оставляем уже названный расход. Новую сумму сверх вашего факта не добавляем."
        : cabinet
          ? "Кабинет уже назван как факт за весь срок. Звонки по этой сумме не считаем."
          : "Больший расход ядро не считает. Чужих сумм и выручки здесь нет.",
    },
  ];
}

export function moveByScenario(source: ScreenSource, scenarioId: ScenarioId | null): OwnerMove {
  const moves = ownerMoves(source);
  return moves.find((move) => move.scenarioId === scenarioId && move.available) ?? moves.find((move) => move.available) ?? moves[0]!;
}

export interface AddressReading {
  place: "2ГИС" | "Яндекс Карты" | "Яндекс Бизнес" | null;
  note: string;
}

export function readAddress(raw: string | undefined): AddressReading | null {
  const text = raw?.trim() ?? "";
  if (!text) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return {
      place: null,
      note: "Этот адрес не разобрался. Сайт мы не открывали. Картину соберём из ваших ответов.",
    };
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = url.pathname.toLowerCase();
  if (host === "2gis.ru" || host.endsWith(".2gis.ru") || host === "2gis.com" || host.endsWith(".2gis.com")) {
    return { place: "2ГИС", note: "Адрес похож на карточку 2ГИС. Страницу мы не открывали." };
  }
  if (host === "business.yandex.ru" || (host.endsWith("yandex.ru") && (path.startsWith("/business") || path.startsWith("/sprav") || path.startsWith("/profile")))) {
    return { place: "Яндекс Бизнес", note: "Адрес похож на карточку Яндекс Бизнеса. Страницу мы не открывали." };
  }
  if (host === "maps.yandex.ru" || host.endsWith(".maps.yandex.ru") || (host.endsWith("yandex.ru") && path.startsWith("/maps"))) {
    return { place: "Яндекс Карты", note: "Адрес похож на карточку Яндекс Карт. Страницу мы не открывали." };
  }
  return {
    place: null,
    note: "Сайт мы не открывали. Категорию, бюджет и срок по адресу не угадываем.",
  };
}

export function ownerSelfSteps(scenarioId: ScenarioId): string[] {
  switch (scenarioId) {
    case "do_not_spend":
      return ["Рекламу сами не запускаете.", "На следующем экране отмечаете карточку, телефон и куда писать звонок."];
    case "test_one_channel":
      return ["До запуска проверяете карточку, телефон и куда писать звонок.", "Другие площадки в этот ход не включаете."];
    case "hold":
      return ["Уже названный расход не увеличиваете.", "Звонки за неделю записываете сами."];
    case "maps_cabinet":
      return ["Оплату кабинета на недели не дробите.", "Звонки можно записать. Прогноз по этой сумме не строим."];
  }
}

export function ownerRecordSteps(source: ScreenSource, scenarioId: ScenarioId): string[] {
  const forecast = runBrief(source.brief);
  const scenario = forecast.scenarios.find((item) => item.id === scenarioId) ?? forecast.scenarios[0];
  if (!scenario) {
    return [];
  }
  return measureFor(forecast, scenario.id).lines.map((line) => `${line.field}. ${line.how}`);
}

export function launchLine(ready: { card?: boolean; phone?: boolean; callLog?: boolean } | undefined, decision: string | null): string {
  const open = Boolean(ready?.card && ready?.phone && ready?.callLog);
  if (!open) {
    return "Запуск после трёх галочек. Пока они пустые, неделю не считаем начатой.";
  }
  if (!decision) {
    return "Готовность есть. Можно запускать и потом записать расход и звонки.";
  }
  return decision;
}
