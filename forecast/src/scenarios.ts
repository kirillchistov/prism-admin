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

function evidenceTag(evidence: Evidence): string {
  switch (evidence.kind) {
    case "fact":
      return "факт прошлого периода";
    case "benchmark":
      return `бенчмарк · ${SOURCES[evidence.sourceId].title}`;
    case "assumption":
      return "допущение, не замер";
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
  return warnings;
}

function testable(channel: ChannelDefinition, horizonWeeks: number): boolean {
  if (channel.readableAfterWeeks > horizonWeeks) {
    return false;
  }
  return !channel.citations.some((citation) => citation.blocksTest);
}

function lowestReadable(channels: readonly ChannelDefinition[]): ChannelDefinition | undefined {
  return [...channels].sort(
    (left, right) => left.minimumReadableSpendRub - right.minimumReadableSpendRub,
  )[0];
}

function doNotSpend(
  budgetRub: number,
  eligible: readonly ChannelDefinition[],
  warnings: readonly string[],
): LocalScenario {
  const cheapest = lowestReadable(eligible);
  const floorWarning = cheapest
    ? `Читаемый тест начинается от ${cheapest.minimumReadableSpendRub} ₽ на канале «${cheapest.name}». Это допущение о пороге, не тариф.`
    : "На этом горизонте нет канала, который модель согласна проверить.";

  return {
    id: "do_not_spend",
    title: "Не тратить",
    summary: "Рекламу не запускать. Сначала записывать, откуда каждый звонок. Потолок потерь — 0 ₽.",
    spendRub: 0,
    unspentRub: budgetRub,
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

function buildHold(brief: LocalBrief, budgetRub: number, warnings: readonly string[]): LocalScenario | null {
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

function buildMapsCabinet(brief: LocalBrief, warnings: readonly string[]): LocalScenario | null {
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
  eligible: readonly ChannelDefinition[],
  budgetRub: number,
  warnings: readonly string[],
): LocalScenario | null {
  const affordable = eligible.filter((channel) => channel.minimumReadableSpendRub <= budgetRub);
  const channel = lowestReadable(affordable);
  if (!channel) {
    return null;
  }

  const spendRub = channel.minimumReadableSpendRub;
  const calls = callsFromSpend(
    spendRub,
    channel.costPerCallRub.lowRub,
    channel.costPerCallRub.highRub,
    channel.costPerCallRub.evidence,
  );
  const lineWarnings = [
    ...warnings,
    "Диапазон звонков посчитан из допущения о цене звонка. Это не замер и не ROMI.",
  ];
  if (channel.caution) {
    lineWarnings.push(channel.caution);
  }
  for (const citation of channel.citations) {
    if (!citation.blocksTest) {
      lineWarnings.push(citation.note);
    }
  }

  return {
    id: "test_one_channel",
    title: "Проверить один канал",
    summary: `Проверить «${channel.name}» на ${spendRub} ₽. Остаток бюджета не распределять. Ожидание звонков — допущение, не замер.`,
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
        evidence: channel.costPerCallRub.evidence,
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

  const scenarios: LocalScenario[] = [doNotSpend(budgetRub, eligible, warnings)];
  const hold = buildHold(brief, budgetRub, warnings);
  if (hold) {
    scenarios.push(hold);
  }
  const test = buildTest(eligible, budgetRub, warnings);
  if (test) {
    scenarios.push(test);
  }
  const mapsCabinet = buildMapsCabinet(brief, warnings);
  if (mapsCabinet) {
    scenarios.push(mapsCabinet);
  }

  return {
    category: brief.category,
    horizonWeeks: brief.horizonWeeks,
    outcome: "calls",
    scenarios,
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
