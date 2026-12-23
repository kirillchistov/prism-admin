import { CATEGORY_LABELS, channelsFor, formatRub, runBrief } from "../../forecast/src/index.ts";
import type { LocalForecast, LocalScenario, ScenarioId } from "../../forecast/src/index.ts";
import type { PictureAnswer, ScreenSource } from "./session.ts";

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
