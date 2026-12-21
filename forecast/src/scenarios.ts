import {
  channelByKey,
  channelsFor,
  MAX_HORIZON_WEEKS,
  MEDICAL_AD_WARNING,
  MIN_READABLE_WEEKS,
} from "./channels.ts";
import { SOURCES } from "./sources.ts";
import type {
  CallRange,
  ChannelDefinition,
  ChannelKey,
  CurrentChannelFact,
  Evidence,
  LocalBrief,
  LocalCategory,
  LocalForecast,
  LocalScenario,
  ScenarioLine,
} from "./types.ts";
import { CHANNEL_KEYS, LOCAL_CATEGORIES, MAPS_TERM_DAYS } from "./types.ts";
import { formatRub, lightMediaMoscowRub, TWOGIS_CITIES, TWOGIS_PRICE_GROUPS, TWOGIS_ROW_EVIDENCE, twogisRowNote } from "./twogis.ts";
import { assertWeekCount, weekDecision, weekFactsFrom, weekReadings, weekWarnings } from "./week.ts";

function evidenceTag(evidence: Evidence): string {
  switch (evidence.kind) {
    case "fact":
      return "Факт";
    case "benchmark":
      return `Бенчмарк · ${SOURCES[evidence.sourceId].title}`;
    case "assumption":
      return "Допущение";
  }
}

function callLabel(low: number, high: number, evidence: Evidence): string {
  const range = low === high ? String(low) : `${low}–${high}`;
  return `${range} звонков · ${evidenceTag(evidence)}`;
}

export function callsFromSpend(
  spendRub: number,
  lowRub: number,
  highRub: number,
  evidence: Evidence,
): CallRange | null {
  if (spendRub <= 0 || lowRub <= 0 || highRub < lowRub) {
    return null;
  }

  const low = Math.floor(spendRub / highRub);
  const high = Math.max(low, Math.ceil(spendRub / lowRub));
  return {
    low,
    high,
    evidence,
    label: callLabel(low, high, evidence),
  };
}

function factCalls(callsPerMonth: number): CallRange {
  const evidence: Evidence = { kind: "fact", source: "brief" };
  return {
    low: callsPerMonth,
    high: callsPerMonth,
    evidence,
    label: callLabel(callsPerMonth, callsPerMonth, evidence),
  };
}

function sumCalls(lines: readonly ScenarioLine[]): CallRange | null {
  if (lines.length === 0 || lines.some((line) => line.calls === null)) {
    return null;
  }

  const present = lines.map((line) => line.calls).filter((calls): calls is CallRange => calls !== null);
  const evidence = present.every((calls) => calls.evidence.kind === "fact")
    ? ({ kind: "fact", source: "brief" } as const)
    : present[0].evidence;
  const low = present.reduce((sum, calls) => sum + calls.low, 0);
  const high = present.reduce((sum, calls) => sum + calls.high, 0);
  return { low, high, evidence, label: callLabel(low, high, evidence) };
}

function assertBrief(brief: LocalBrief): void {
  if (!LOCAL_CATEGORIES.includes(brief.category)) {
    throw new Error(`Неизвестная категория: ${String(brief.category)}`);
  }
  if (!Number.isInteger(brief.monthlyBudgetRub) || brief.monthlyBudgetRub < 0) {
    throw new Error("monthlyBudgetRub должен быть целым числом ≥ 0");
  }
  if (!Number.isInteger(brief.horizonWeeks) || brief.horizonWeeks < 1) {
    throw new Error("horizonWeeks должен быть целым числом ≥ 1");
  }
  assertWeekCount(brief);

  for (const fact of brief.currentChannels ?? []) {
    if (!CHANNEL_KEYS.includes(fact.channel)) {
      throw new Error(`Неизвестный канал: ${String(fact.channel)}`);
    }
    if (!Number.isInteger(fact.monthlySpendRub) || fact.monthlySpendRub < 0) {
      throw new Error("monthlySpendRub должен быть целым числом ≥ 0");
    }
    if (fact.callsPerMonth !== undefined && (!Number.isInteger(fact.callsPerMonth) || fact.callsPerMonth < 0)) {
      throw new Error("callsPerMonth должен быть целым числом ≥ 0");
    }
  }

  const quote = brief.mapsCabinet;
  if (quote) {
    if (!Number.isInteger(quote.priceRub) || quote.priceRub <= 0) {
      throw new Error("mapsCabinet.priceRub должен быть целым числом > 0");
    }
    if (!MAPS_TERM_DAYS.includes(quote.termDays)) {
      throw new Error("mapsCabinet.termDays должен быть 90, 180 или 360");
    }
  }

  const place = brief.twogis;
  if (place) {
    if (!TWOGIS_CITIES.includes(place.city)) {
      throw new Error("twogis.city вне реестра прайса");
    }
    if (!TWOGIS_PRICE_GROUPS.includes(place.priceGroup)) {
      throw new Error("twogis.priceGroup должен быть от 1 до 5");
    }
  }
}

function spendFor(channel: ChannelDefinition, brief: LocalBrief): number {
  if (channel.key === "twogis" && brief.twogis) {
    return lightMediaMoscowRub(brief.twogis.priceGroup);
  }
  return channel.minimumReadableSpendRub;
}

function sharedWarnings(brief: LocalBrief, eligibilityWeeks: number): string[] {
  const warnings: string[] = [];
  if (brief.horizonWeeks > MAX_HORIZON_WEEKS) {
    warnings.push(`Демо не обещает исход дальше ${MAX_HORIZON_WEEKS} недель. Каналы проверены на этот срок.`);
  }
  if (eligibilityWeeks < MIN_READABLE_WEEKS) {
    warnings.push("Горизонт короче 4 недель: читаемого теста нет.");
  }
  if (brief.category === "clinic") {
    warnings.push(MEDICAL_AD_WARNING);
  }

  const categoryChannels = channelsFor(brief.category);
  for (const channel of categoryChannels) {
    for (const citation of channel.citations) {
      if (citation.blocksTest) {
        warnings.push(citation.note);
      }
    }
  }

  const allowed = new Set(categoryChannels.map((channel) => channel.key));
  for (const fact of brief.currentChannels ?? []) {
    if (!allowed.has(fact.channel)) {
      warnings.push(`Канал «${channelByKey(fact.channel).name}» для этой категории не считается.`);
    }
  }
  for (const recorded of weekWarnings(brief)) {
    warnings.push(recorded);
  }
  return warnings;
}

function testable(channel: ChannelDefinition, horizonWeeks: number): boolean {
  if (channel.readableAfterWeeks > horizonWeeks) {
    return false;
  }
  return !channel.citations.some((citation) => citation.blocksTest);
}

function lowestReadable(channels: readonly ChannelDefinition[], brief: LocalBrief): ChannelDefinition | undefined {
  return [...channels].sort((left, right) => spendFor(left, brief) - spendFor(right, brief))[0];
}

type ScenarioDraft = Omit<LocalScenario, "weekReadings" | "weekDecision">;

function withReadings(brief: LocalBrief, scenario: ScenarioDraft): LocalScenario {
  return {
    ...scenario,
    weekReadings: weekReadings(brief, scenario),
    weekDecision: weekDecision(brief, scenario),
  };
}

function doNotSpend(
  brief: LocalBrief,
  eligible: readonly ChannelDefinition[],
  warnings: readonly string[],
): ScenarioDraft {
  const cheapest = lowestReadable(eligible, brief);
  const floorWarning = cheapest
    ? cheapest.key === "twogis" && brief.twogis
      ? `Читаемый тест начинается от ${formatRub(spendFor(cheapest, brief))} на канале «${cheapest.name}». Сумма — строка прайса, не допущение.`
      : `Читаемый тест начинается от ${spendFor(cheapest, brief)} ₽ на канале «${cheapest.name}». Это допущение о пороге, не тариф.`
    : "На этом горизонте нет канала, который модель согласна проверить.";

  return {
    id: "do_not_spend",
    title: "Не тратить",
    summary: "Рекламу не запускать. Сначала записывать, откуда каждый звонок. Потолок потерь — 0 ₽.",
    spendRub: 0,
    unspentRub: brief.monthlyBudgetRub,
    lossCeilingRub: 0,
    calls: null,
    lines: [],
    warnings: [...warnings, floorWarning, "Записывать число звонков и источник: карта, поиск, вывеска, повторный."],
  };
}

function holdFacts(brief: LocalBrief): CurrentChannelFact[] {
  const allowed = new Set(channelsFor(brief.category).map((channel) => channel.key));
  return (brief.currentChannels ?? []).filter((fact) => fact.monthlySpendRub > 0 && allowed.has(fact.channel));
}

function buildHold(brief: LocalBrief, budgetRub: number, warnings: readonly string[]): ScenarioDraft | null {
  const facts = holdFacts(brief);
  if (facts.length === 0) {
    return null;
  }

  const lines: ScenarioLine[] = facts.map((fact) => {
    const channel = channelByKey(fact.channel);
    if (fact.callsPerMonth === undefined) {
      return {
        channel: fact.channel,
        name: channel.name,
        spendRub: fact.monthlySpendRub,
        calls: null,
        evidence: {
          kind: "assumption",
          reason: "Расход без посчитанных звонков ничего не доказывает.",
        },
      };
    }
    return {
      channel: fact.channel,
      name: channel.name,
      spendRub: fact.monthlySpendRub,
      calls: factCalls(fact.callsPerMonth),
      evidence: { kind: "fact", source: "brief" },
    };
  });

  const spendRub = lines.reduce((sum, line) => sum + line.spendRub, 0);
  const hasGap = lines.some((line) => line.calls === null);
  const extra = [...warnings];
  if (spendRub > budgetRub) {
    extra.push("Текущий расход выше названного бюджета. Сценарий удержания его не режет и не обещает уложить в бюджет.");
  }
  if (hasGap) {
    extra.push("По расходу без звонков прогноз не строится.");
  }

  return {
    id: "hold",
    title: "Держать текущий расход",
    summary: hasGap
      ? "Текущий расход не подтверждён звонками. Модель не строит по нему прогноз."
      : "Оставить текущий расход. Звонки — факт прошлого периода, не обещание следующего.",
    spendRub,
    unspentRub: Math.max(0, budgetRub - spendRub),
    lossCeilingRub: spendRub,
    calls: sumCalls(lines),
    lines,
    warnings: extra,
  };
}

function buildMapsCabinet(brief: LocalBrief, warnings: readonly string[]): ScenarioDraft | null {
  const quote = brief.mapsCabinet;
  if (!quote) {
    return null;
  }

  const horizonDays = Math.min(brief.horizonWeeks, MAX_HORIZON_WEEKS) * 7;
  const extra = [...warnings];
  if (quote.termDays > horizonDays) {
    extra.push(
      `Срок кабинета ${quote.termDays} дней длиннее горизонта демо. Это обязательство по подписке, не читаемый тест на ${MIN_READABLE_WEEKS} недели.`,
    );
  }
  extra.push("Звонки по сумме кабинета не считаются: цена звонка по-прежнему без источника.");
  extra.push("Бюджет брифа — за месяц, сумма кабинета — за весь срок. Модель их не делит.");

  const channel = channelByKey("yandex_maps");
  return {
    id: "maps_cabinet",
    title: "Срок из кабинета Яндекс Бизнеса",
    summary: `Кабинет просит ${quote.priceRub} ₽ за ${quote.termDays} дней. Это не месячный тест и не прогноз звонков.`,
    spendRub: quote.priceRub,
    unspentRub: brief.monthlyBudgetRub,
    lossCeilingRub: quote.priceRub,
    calls: null,
    lines: [
      {
        channel: channel.key,
        name: channel.name,
        spendRub: quote.priceRub,
        calls: null,
        evidence: { kind: "fact", source: "brief" },
      },
    ],
    warnings: extra,
  };
}

function buildTest(
  brief: LocalBrief,
  eligible: readonly ChannelDefinition[],
  warnings: readonly string[],
): ScenarioDraft | null {
  const budgetRub = brief.monthlyBudgetRub;
  const affordable = eligible.filter((channel) => spendFor(channel, brief) <= budgetRub);
  const channel = lowestReadable(affordable, brief);
  if (!channel) {
    return null;
  }

  const quotedTwogis = channel.key === "twogis" && brief.twogis !== undefined;
  const spendRub = spendFor(channel, brief);
  const calls = callsFromSpend(
    spendRub,
    channel.costPerCallRub.lowRub,
    channel.costPerCallRub.highRub,
    channel.costPerCallRub.evidence,
  );
  const lineWarnings = [
    ...warnings,
    "Диапазон посчитан из примерной цены одного звонка. Это оценка, не отчёт из кабинета.",
  ];
  if (channel.caution) {
    lineWarnings.push(channel.caution);
  }
  for (const citation of channel.citations) {
    if (!citation.blocksTest && !(quotedTwogis && citation.sourceId === "twogisPriceList")) {
      lineWarnings.push(citation.note);
    }
  }
  if (quotedTwogis && brief.twogis) {
    lineWarnings.push(twogisRowNote(brief.twogis.priceGroup));
  }

  const spendLabel = quotedTwogis ? formatRub(spendRub) : `${spendRub} ₽`;
  return {
    id: "test_one_channel",
    title: "Проверить один канал",
    summary: quotedTwogis
      ? `Проверить «${channel.name}» на ${spendLabel}. Сумма из прайса 2ГИС. Остаток бюджета остаётся у вас. Звонки — оценка, не отчёт.`
      : `Проверить «${channel.name}» на ${spendLabel}. Остаток бюджета остаётся у вас. Звонки — оценка, не отчёт.`,
    spendRub,
    unspentRub: budgetRub - spendRub,
    lossCeilingRub: spendRub,
    calls,
    lines: [
      {
        channel: channel.key,
        name: channel.name,
        spendRub,
        calls,
        evidence: quotedTwogis ? TWOGIS_ROW_EVIDENCE : channel.costPerCallRub.evidence,
      },
    ],
    warnings: lineWarnings,
  };
}

export function buildLocalForecast(brief: LocalBrief): LocalForecast {
  assertBrief(brief);
  const budgetRub = brief.monthlyBudgetRub;
  const eligibilityWeeks = Math.min(brief.horizonWeeks, MAX_HORIZON_WEEKS);
  const warnings = sharedWarnings(brief, eligibilityWeeks);
  const eligible = channelsFor(brief.category).filter((channel) => testable(channel, eligibilityWeeks));

  const scenarios: LocalScenario[] = [withReadings(brief, doNotSpend(brief, eligible, warnings))];
  const hold = buildHold(brief, budgetRub, warnings);
  if (hold) {
    scenarios.push(withReadings(brief, hold));
  }
  const test = buildTest(brief, eligible, warnings);
  if (test) {
    scenarios.push(withReadings(brief, test));
  }
  const mapsCabinet = buildMapsCabinet(brief, warnings);
  if (mapsCabinet) {
    scenarios.push(withReadings(brief, mapsCabinet));
  }

  const weekFacts = weekFactsFrom(brief);
  return {
    category: brief.category,
    horizonWeeks: brief.horizonWeeks,
    outcome: "calls",
    scenarios,
    weekFacts,
    weekFact: weekFacts[0] ?? null,
  };
}

export function forecastKeys(value: unknown): string[] {
  if (value === null || typeof value !== "object") {
    return [];
  }
  return Object.entries(value).flatMap(([key, nested]) => [key, ...forecastKeys(nested)]);
}

export function channelKeysFor(category: LocalCategory): ChannelKey[] {
  return channelsFor(category).map((channel) => channel.key);
}
