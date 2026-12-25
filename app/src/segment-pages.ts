import {
  dealCostToDeal,
  dealWeekDecision,
  dealWeekFacts,
  dealWeekReadings,
  formatRub,
  MARKETPLACE_LABELS,
  MARKETPLACES,
  marketOtherCompare,
  marketProducts,
  marketSiteCompare,
  marketSkuMove,
  marketWeekDecision,
  marketWeekFacts,
  marketWeekReadings,
  runDealBrief,
  runMarketBrief,
  skuRemainder,
} from "../../forecast/src/index.ts";
import type { DealScenario, DealScenarioId, MarketScenario, MarketScenarioId, MarketSku } from "../../forecast/src/index.ts";
import { pictureLabel } from "./corridor.ts";
import { appHref } from "./routes.ts";
import type { PageId } from "./routes.ts";
import { dealExports, marketExports } from "./segment-session.ts";
import type { DealSource, MarketSource } from "./segment-session.ts";
import type { PictureAnswer, UsefulnessScore } from "./session.ts";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function selected(current: string, value: string): string {
  return current === value ? " selected" : "";
}

function pictureSelect(name: string, value: PictureAnswer | undefined): string {
  return `<select name="${name}"><option value=""${value ? "" : " selected"}>Не знаю</option><option value="yes"${value === "yes" ? " selected" : ""}>Да</option><option value="no"${value === "no" ? " selected" : ""}>Нет</option></select>`;
}

function moneyValue(value: number | undefined): string {
  return value === undefined ? "" : String(value);
}

function tag(label: string, kind: string): string {
  return `<span class="tag" data-kind="${escapeHtml(kind)}">${escapeHtml(label)}</span>`;
}

const FACT = tag("Факт", "fact");
const RULE = tag("Правило", "rule");
const DRAFT = tag("Черновик", "draft");

function nav(steps: readonly { path: string; id: string; label: string }[], page: PageId): string {
  const items = steps
    .map((step) => {
      const current = step.id === page ? ` aria-current="step"` : "";
      return `<li><a href="${appHref(step.path)}"${current}>${escapeHtml(step.label)}</a></li>`;
    })
    .join("");
  return `<nav class="pass corridor-pass" aria-label="Путь собственника"><ol>${items}</ol></nav>`;
}

const SHOP_STEPS = [
  { path: "/shop/start", id: "shop-start", label: "Кто вы" },
  { path: "/shop/now", id: "shop-now", label: "Что сейчас" },
  { path: "/shop/moves", id: "shop-moves", label: "Ход" },
  { path: "/shop/plan", id: "shop-plan", label: "План" },
  { path: "/shop/week", id: "shop-week", label: "Неделя" },
] as const;

const DEAL_STEPS = [
  { path: "/deal/start", id: "deal-start", label: "Кто вы" },
  { path: "/deal/now", id: "deal-now", label: "Что сейчас" },
  { path: "/deal/moves", id: "deal-moves", label: "Ход" },
  { path: "/deal/plan", id: "deal-plan", label: "План" },
  { path: "/deal/week", id: "deal-week", label: "Неделя" },
] as const;

function marketBanner(source: MarketSource): string {
  const label = MARKETPLACE_LABELS[source.brief.marketplace];
  const money = formatRub(source.brief.monthlyBudgetRub);
  const forget = `<button type="button" id="forget-brief">Вернуть пример</button>`;
  if (source.origin === "brief") {
    return `<p class="banner">Ваш бриф: ${escapeHtml(label)}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. ${forget}</p>`;
  }
  return `<p class="banner">Пример: ${escapeHtml(label)}, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. Цифры товара — факты примера, не средние по рынку. <span class="tag" data-kind="example">Пример</span> ${forget}</p>`;
}

function dealBanner(source: DealSource): string {
  const money = formatRub(source.brief.monthlyBudgetRub);
  const forget = `<button type="button" id="forget-brief">Вернуть пример</button>`;
  if (source.origin === "brief") {
    return `<p class="banner">Ваш бриф: B2B, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. ${forget}</p>`;
  }
  return `<p class="banner">Пример: B2B, ${escapeHtml(money)} в месяц, ${source.brief.horizonWeeks} недель. Сумма проверки названа в примере. Сделки из неё не считаются. <span class="tag" data-kind="example">Пример</span> ${forget}</p>`;
}

function marketScenario(source: MarketSource): MarketScenario {
  const forecast = runMarketBrief(source.brief);
  return forecast.scenarios.find((item) => item.id === source.scenarioId) ?? forecast.scenarios[0]!;
}

function dealScenario(source: DealSource): DealScenario {
  const forecast = runDealBrief(source.brief);
  return forecast.scenarios.find((item) => item.id === source.scenarioId) ?? forecast.scenarios[0]!;
}

interface SegmentMove<Id extends string> {
  title: string;
  scenarioId: Id | null;
  available: boolean;
  spendRub: number | null;
  unspentRub: number | null;
  ceilingRub: number | null;
  resultLabel: string;
  resultKind: "fact" | "rule";
  spendKind: "fact" | "rule";
  note: string;
}

export function marketMoves(source: MarketSource): SegmentMove<MarketScenarioId>[] {
  const forecast = runMarketBrief(source.brief);
  const stop = forecast.scenarios.find((item) => item.id === "do_not_promote")!;
  const keep = forecast.scenarios.find((item) => item.id === "keep_promo");
  const cut = forecast.scenarios.find((item) => item.id === "cut_promo");
  const usual = cut ?? keep;
  return [
    {
      title: "Осторожно",
      scenarioId: stop.id,
      available: true,
      spendRub: stop.spendRub,
      unspentRub: stop.unspentRub,
      ceilingRub: stop.lossCeilingRub,
      resultLabel: stop.remainderLabel,
      resultKind: stop.remainderRub === null ? "rule" : "fact",
      spendKind: "rule",
      note: stop.summary,
    },
    {
      title: "Обычно",
      scenarioId: usual?.id ?? null,
      available: Boolean(usual),
      spendRub: usual?.spendRub ?? null,
      unspentRub: usual?.unspentRub ?? null,
      ceilingRub: usual?.lossCeilingRub ?? null,
      resultLabel: usual?.remainderLabel ?? "Остаток не назван. Среднюю комиссию не подставляем.",
      resultKind: usual?.remainderRub == null ? "rule" : "fact",
      spendKind: usual?.id === "keep_promo" ? "fact" : "rule",
      note: usual?.summary ?? "Пока цена, комиссия, логистика, себестоимость и продвижение не названы все, обычный ход закрыт.",
    },
    {
      title: "Смелее",
      scenarioId: null,
      available: false,
      spendRub: null,
      unspentRub: null,
      ceilingRub: null,
      resultLabel: "Большую ставку ядро не считает.",
      resultKind: "rule",
      spendKind: "rule",
      note: "Чужих ставок и новой выручки здесь нет.",
    },
  ];
}

export function dealMoves(source: DealSource): SegmentMove<DealScenarioId>[] {
  const forecast = runDealBrief(source.brief);
  const stop = forecast.scenarios.find((item) => item.id === "do_not_spend")!;
  const test = forecast.scenarios.find((item) => item.id === "test_one_channel");
  const hold = forecast.scenarios.find((item) => item.id === "hold");
  const usual = test ?? hold;
  return [
    {
      title: "Осторожно",
      scenarioId: stop.id,
      available: true,
      spendRub: stop.spendRub,
      unspentRub: stop.unspentRub,
      ceilingRub: stop.lossCeilingRub,
      resultLabel: stop.resultLabel,
      resultKind: source.brief.currentInquiries === undefined && source.brief.currentDeals === undefined ? "rule" : "fact",
      spendKind: "rule",
      note: stop.summary,
    },
    {
      title: "Обычно",
      scenarioId: usual?.id ?? null,
      available: Boolean(usual),
      spendRub: usual?.spendRub ?? null,
      unspentRub: usual?.unspentRub ?? null,
      ceilingRub: usual?.lossCeilingRub ?? null,
      resultLabel: usual?.resultLabel ?? stop.resultLabel,
      resultKind: source.brief.currentInquiries === undefined && source.brief.currentDeals === undefined ? "rule" : "fact",
      spendKind: usual ? "fact" : "rule",
      note: usual?.summary ?? "Сумму проверки не назвали, поэтому обычный ход закрыт.",
    },
    {
      title: "Смелее",
      scenarioId: null,
      available: false,
      spendRub: null,
      unspentRub: null,
      ceilingRub: null,
      resultLabel: "Больший расход ядро не считает.",
      resultKind: "rule",
      spendKind: "rule",
      note: "Сделку из большей суммы не обещаем.",
    },
  ];
}

function moveCards<Id extends string>(moves: SegmentMove<Id>[], chosenId: string | null): string {
  return moves
    .map((move) => {
      const chosen = move.available && move.scenarioId === chosenId;
      const figures = move.available
        ? `<p>${move.spendKind === "fact" ? FACT : RULE} Уходит ${escapeHtml(formatRub(move.spendRub ?? 0))}. Остаётся ${escapeHtml(formatRub(move.unspentRub ?? 0))}. Потолок потерь ${escapeHtml(formatRub(move.ceilingRub ?? 0))}.</p><p>${move.resultKind === "fact" ? FACT : RULE} ${escapeHtml(move.resultLabel)}</p>`
        : `<p>Этот ход сейчас недоступен.</p>`;
      const action =
        move.available && move.scenarioId
          ? `<button class="btn${chosen ? "" : " btn-ghost"}" type="button" data-segment-move="${escapeHtml(move.scenarioId)}">${chosen ? "Этот ход выбран" : "Выбрать ход"}</button>`
          : "";
      return `<article class="block${chosen ? " is-chosen" : ""}"><div class="block-head"><div><h2>${escapeHtml(move.title)}</h2><p class="subhead">${escapeHtml(move.note)}</p></div></div>${figures}${action}</article>`;
    })
    .join("");
}

function launchLine(open: boolean, readyText: string): string {
  return open ? readyText : "Запуск после трёх галочек. Пока они пустые, неделю не считаем начатой.";
}

function namedMoney(label: string, value: number | undefined, empty: string): string {
  return value === undefined ? empty : `${label} ${formatRub(value)}`;
}

function skuFactLines(sku: MarketSku | undefined): string[] {
  if (!sku?.name.trim()) {
    return ["Товар не назван."];
  }
  return [
    `Товар: ${sku.name}.`,
    namedMoney("Цена", sku.priceRub, "Цена не названа"),
    namedMoney("Комиссия", sku.commissionRub, "Комиссия не названа"),
    namedMoney("Логистика", sku.logisticsRub, "Логистика не названа"),
    namedMoney("Себестоимость", sku.costRub, "Себестоимость не названа"),
    namedMoney("Продвижение", sku.promoRub, "Продвижение не названо"),
  ];
}

function shopCardDraft(source: MarketSource, sku: MarketSku | undefined = source.brief.sku): string {
  const marketplace = MARKETPLACE_LABELS[source.brief.marketplace];
  const lines = skuFactLines(sku);
  return `${marketplace}. ${lines.join(" ")} Описание, фото и чужие цены черновик не дописывает.`;
}

function shopCardDrafts(source: MarketSource): string {
  return marketProducts(source.brief)
    .map((sku) => `<p class="week-beside">${DRAFT} ${escapeHtml(shopCardDraft(source, sku))}</p>`)
    .join("");
}

function extraSkuMoves(source: MarketSource): string {
  const extras = marketProducts(source.brief).slice(1);
  if (extras.length === 0) {
    return "";
  }
  return extras
    .map((sku) => {
      const move = marketSkuMove(sku);
      const remainder = move.remainderRub === null ? `${RULE} остаток не назван` : `${FACT} ${escapeHtml(formatRub(move.remainderRub))}`;
      return `<article class="block"><div class="block-head"><div><h2>${escapeHtml(sku.name)}</h2><p class="subhead">${escapeHtml(move.title)}</p></div></div><p>${remainder}</p></article>`;
    })
    .join("");
}

function dealExportHistory(source: DealSource): string {
  const items = dealExports(source);
  if (items.length === 0) {
    return `<p class="subhead">Файла пока нет.</p>`;
  }
  return items
    .map(
      (text, index) =>
        `<p class="week-beside">${FACT} ${escapeHtml(text)} ${tag("Источник · CRM или таблица", "fact")} <button type="button" class="btn btn-ghost" data-drop-export="${index}">Убрать эту вставку</button></p>`,
    )
    .join("");
}

function shopExportHistory(source: MarketSource): string {
  const items = marketExports(source);
  if (items.length === 0) {
    return `<p class="subhead">Файла пока нет.</p>`;
  }
  return items
    .map(
      (item, index) =>
        `<p class="week-beside">${FACT} ${escapeHtml(item.text)} ${tag(`Источник · ${MARKETPLACE_LABELS[item.marketplace]}`, "fact")} <button type="button" class="btn btn-ghost" data-drop-export="${index}">Убрать эту вставку</button></p>`,
    )
    .join("");
}

function usefulnessForm(score: UsefulnessScore | undefined): string {
  const buttons = [1, 2, 3, 4, 5]
    .map((value) => {
      const pressed = score === value;
      const klass = pressed ? "btn" : "btn btn-ghost";
      return `<button class="${klass}" type="button" data-useful="${value}" aria-pressed="${pressed ? "true" : "false"}">${value}</button>`;
    })
    .join("");
  return `<section id="useful" class="block"><div class="block-head"><div><h2>Насколько этот план полезен?</h2><p class="subhead">Оценка остаётся у этого брифа. Расчёт она не меняет.</p></div></div><div class="account-actions" id="usefulness">${buttons}</div></section>`;
}

function planCopy(title: string, lines: readonly string[]): string {
  const plain = escapeHtml(lines.join("\n"));
  return `<div class="plan"><div class="plan-head"><h3>${escapeHtml(title)}</h3><button type="button" class="btn btn-ghost" data-copy-plan>Скопировать текст</button></div><ul class="check">${lines.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul><pre class="plan-sheet">${plain}</pre></div>`;
}

function otherPlaceFields(source: MarketSource): string {
  const other = source.brief.otherPlace;
  const options = MARKETPLACES.map(
    (place) => `<option value="${place}"${other?.marketplace === place ? " selected" : ""}>${escapeHtml(MARKETPLACE_LABELS[place])}</option>`,
  ).join("");
  return `<fieldset><legend>Вторая площадка</legend>
        <label>Площадка<select name="otherMarketplace"><option value="">Не названа</option>${options}</select></label>
        <label>Товар<input name="otherName" type="text" value="${escapeHtml(other?.sku.name ?? "")}" placeholder="тот же товар" /></label>
        <label>Цена продажи, ₽<input name="otherPriceRub" type="number" min="1" step="1" value="${moneyValue(other?.sku.priceRub)}" /></label>
        <label>Комиссия, ₽<input name="otherCommissionRub" type="number" min="0" step="1" value="${moneyValue(other?.sku.commissionRub)}" /></label>
        <label>Логистика, ₽<input name="otherLogisticsRub" type="number" min="0" step="1" value="${moneyValue(other?.sku.logisticsRub)}" /></label>
        <label>Себестоимость, ₽<input name="otherCostRub" type="number" min="0" step="1" value="${moneyValue(other?.sku.costRub)}" /></label>
        <label>Продвижение с продажи, ₽<input name="otherPromoRub" type="number" min="0" step="1" value="${moneyValue(other?.sku.promoRub)}" /></label>
      </fieldset>`;
}

function shopWeekReading(source: MarketSource): string {
  const facts = marketWeekFacts(source.brief);
  const readings = marketWeekReadings(source.brief);
  if (facts.length === 0) {
    return `<p class="subhead">Заказы, комиссия и продвижение за неделю пока не записаны.</p>`;
  }
  return facts
    .map((fact, index) => {
      const reading = readings[index];
      return `<p class="week-beside">${FACT} ${escapeHtml(fact.text)} <button type="button" class="btn btn-ghost" data-drop-week="${index}">Убрать эту запись</button></p>${reading ? `<p class="week-beside">${RULE} ${escapeHtml(reading.text)}</p>` : ""}`;
    })
    .join("");
}

function skuFields(prefix: string, sku: MarketSku | undefined, title: string): string {
  return `<fieldset><legend>${escapeHtml(title)}</legend>
        <label>Товар<input name="${prefix}Name" type="text" value="${escapeHtml(sku?.name ?? "")}" placeholder="если есть" /></label>
        <label>Цена продажи, ₽<input name="${prefix}PriceRub" type="number" min="1" step="1" value="${moneyValue(sku?.priceRub)}" /></label>
        <label>Комиссия, ₽<input name="${prefix}CommissionRub" type="number" min="0" step="1" value="${moneyValue(sku?.commissionRub)}" /></label>
        <label>Логистика, ₽<input name="${prefix}LogisticsRub" type="number" min="0" step="1" value="${moneyValue(sku?.logisticsRub)}" /></label>
        <label>Себестоимость, ₽<input name="${prefix}CostRub" type="number" min="0" step="1" value="${moneyValue(sku?.costRub)}" /></label>
        <label>Продвижение с продажи, ₽<input name="${prefix}PromoRub" type="number" min="0" step="1" value="${moneyValue(sku?.promoRub)}" /></label>
      </fieldset>`;
}

function productRemainders(source: MarketSource): string {
  return marketProducts(source.brief)
    .slice(1)
    .map((sku) => {
      const remainder = skuRemainder(sku);
      const label = remainder === null ? `${RULE} остаток не назван` : `${FACT} ${escapeHtml(formatRub(remainder))}`;
      return `<li><span>${escapeHtml(sku.name)}</span><span>${label}</span></li>`;
    })
    .join("");
}

function dealWeekReading(source: DealSource): string {
  const facts = dealWeekFacts(source.brief);
  const readings = dealWeekReadings(source.brief);
  if (facts.length === 0) {
    return `<p class="subhead">Расход, заявки и разговоры за неделю пока не записаны.</p>`;
  }
  return facts
    .map((fact, index) => {
      const reading = readings[index];
      return `<p class="week-beside">${FACT} ${escapeHtml(fact.text)} <button type="button" class="btn btn-ghost" data-drop-week="${index}">Убрать эту запись</button></p>${reading ? `<p class="week-beside">${RULE} ${escapeHtml(reading.text)}</p>` : ""}`;
    })
    .join("");
}

function dealLetterDraft(source: DealSource): string {
  const cycle = source.brief.dealCycleWeeks === undefined ? "цикл не назван" : `цикл ${source.brief.dealCycleWeeks} недель`;
  const test = source.brief.testSpendRub === undefined ? "сумма проверки не названа" : `проверка ${formatRub(source.brief.testSpendRub)}`;
  const inquiries = source.brief.currentInquiries === undefined ? "заявки не названы" : `заявки: ${source.brief.currentInquiries}`;
  const deals = source.brief.currentDeals === undefined ? "сделки не названы" : `сделки: ${source.brief.currentDeals}`;
  return `Бюджет ${formatRub(source.brief.monthlyBudgetRub)}. Срок ${source.brief.horizonWeeks} недель. ${cycle}. ${test}. ${inquiries}. ${deals}. Текст объявления и обещание сделки черновик не дописывает.`;
}

export function renderShopPage(page: PageId, source: MarketSource): string {
  const forecast = runMarketBrief(source.brief);
  const scenario = marketScenario(source);
  const sku = source.brief.sku;
  const own = source.origin === "brief";
  if (page === "shop-start") {
    return `<div class="screen corridor">
      ${nav(SHOP_STEPS, page)}
      <header class="page-head"><h1>Кто вы</h1><p>Площадка, бюджет и срок до конца сезона. Товар можно назвать сразу. Пустое поле средней ценой не заполняется.</p></header>
      <form id="shop-start" class="panel">
        <label>Площадка<select name="marketplace" required><option value="">Выберите</option><option value="wildberries"${selected(own ? source.brief.marketplace : "", "wildberries")}>Wildberries</option><option value="ozon"${selected(own ? source.brief.marketplace : "", "ozon")}>Ozon</option><option value="yandex_market"${selected(own ? source.brief.marketplace : "", "yandex_market")}>Яндекс Маркет</option></select></label>
        <label>Бюджет продвижения в месяц, ₽<input name="monthlyBudgetRub" type="number" min="0" step="1" value="${own ? source.brief.monthlyBudgetRub : ""}" required /></label>
        <label>Срок, недели<input name="horizonWeeks" type="number" min="1" step="1" value="${own ? source.brief.horizonWeeks : ""}" required /></label>
        <label>Товар<input name="skuName" type="text" value="${escapeHtml(own ? sku?.name ?? "" : "")}" placeholder="если уже беспокоит" /></label>
        <button class="btn" type="submit">Дальше</button>
        <p id="error" role="alert"></p>
      </form>
      <p class="subhead"><a href="${appHref("/shop/now")}" id="open-shop-sample">Открыть пример площадки</a></p>
    </div>`;
  }
  if (page === "shop-now") {
    const picture = source.picture;
    return `<div class="screen corridor">
      ${nav(SHOP_STEPS, page)}
      ${marketBanner(source)}
      <header class="page-head"><h1>Что сейчас</h1><p>Назовите суммы из кабинета. Пустая комиссия остаётся пустой.</p></header>
      <form id="shop-now" class="panel">
        <label>Выгрузка кабинета есть?${pictureSelect("exportReady", picture?.exportReady)}</label>
        <label>Комиссию знаете?${pictureSelect("commissionKnown", picture?.commissionKnown)}</label>
        <label>Ставку продвижения знаете?${pictureSelect("promoKnown", picture?.promoKnown)}</label>
        <label>Заказы считаете?${pictureSelect("ordersCounted", picture?.ordersCounted)}</label>
        <label>Товар<input name="skuName" type="text" value="${escapeHtml(sku?.name ?? "")}" placeholder="если есть" /></label>
        <label>Цена продажи, ₽<input name="priceRub" type="number" min="1" step="1" value="${moneyValue(sku?.priceRub)}" /></label>
        <label>Комиссия, ₽<input name="commissionRub" type="number" min="0" step="1" value="${moneyValue(sku?.commissionRub)}" /></label>
        <label>Логистика, ₽<input name="logisticsRub" type="number" min="0" step="1" value="${moneyValue(sku?.logisticsRub)}" /></label>
        <label>Себестоимость, ₽<input name="costRub" type="number" min="0" step="1" value="${moneyValue(sku?.costRub)}" /></label>
        <label>Продвижение с продажи, ₽<input name="promoRub" type="number" min="0" step="1" value="${moneyValue(sku?.promoRub)}" /></label>
        ${skuFields("sku2", source.brief.moreSkus?.[0], "Второй товар")}
        ${skuFields("sku3", source.brief.moreSkus?.[1], "Третий товар")}
        ${skuFields("site", source.brief.ownSite, "Свой сайт")}
        ${otherPlaceFields(source)}
        <button class="btn" type="submit">Дальше</button>
      </form>
      <section id="shop-export" class="block"><div class="block-head"><div><h2>Выгрузка</h2><p class="subhead">Текст или CSV остаётся фактом этой площадки. Остаток из файла не считается.</p></div></div>
        ${shopExportHistory(source)}
        <form id="shop-export-paste" class="review-form"><label>Текст или CSV<textarea name="exportText" rows="4"></textarea></label><p id="shop-export-error"></p><button class="btn" type="submit">Записать факт</button></form>
      </section>
      <section class="block"><div class="block-head"><div><h2>Сейчас</h2></div></div>
        <ul class="check">
          <li><span>Выгрузка</span><span>${escapeHtml(pictureLabel(picture?.exportReady))}</span></li>
          <li><span>Комиссия</span><span>${escapeHtml(pictureLabel(picture?.commissionKnown))}</span></li>
          <li><span>Продвижение</span><span>${escapeHtml(pictureLabel(picture?.promoKnown))}</span></li>
          <li><span>Заказы</span><span>${escapeHtml(pictureLabel(picture?.ordersCounted))}</span></li>
          <li><span>Остаток</span><span>${forecast.remainderRub === null ? `${RULE} не назван` : `${FACT} ${escapeHtml(formatRub(forecast.remainderRub))}`}</span></li>
          ${productRemainders(source)}
          <li><span>Свой сайт</span><span>${escapeHtml(marketSiteCompare(source.brief))}</span></li>
          <li><span>Вторая площадка</span><span>${escapeHtml(marketOtherCompare(source.brief))}</span></li>
        </ul>
      </section>
    </div>`;
  }
  if (page === "shop-moves") {
    const why =
      forecast.remainderRub === null
        ? "Пока суммы товара не названы все, остаток не считаем и среднюю комиссию не подставляем."
        : forecast.remainderRub < 0
          ? "После названных сумм продажа уже в минусе. В этом сезоне решаем, урезать ли продвижение."
          : "После названных сумм продажа ещё оставляет деньги. В этом сезоне решаем, держать ли текущее продвижение.";
    return `<div class="screen corridor">
      ${nav(SHOP_STEPS, page)}
      ${marketBanner(source)}
      <header class="page-head"><h1>Зачем и какой ход</h1><p>${escapeHtml(why)}</p></header>
      <div class="stack">${moveCards(marketMoves(source), scenario.id)}</div>
      ${extraSkuMoves(source)}
      <p><a class="btn" href="${appHref("/shop/plan")}">К плану</a></p>
    </div>`;
  }
  if (page === "shop-plan") {
    const move = marketMoves(source).find((item) => item.scenarioId === scenario.id) ?? marketMoves(source)[0]!;
    const self =
      scenario.id === "do_not_promote" || scenario.id === "cut_promo"
        ? ["Ставку продвижения не поднимаете.", "Сверяете названные суммы товара с кабинетом."]
        : ["Оставляете названную ставку.", "У каждого названного товара свой ход на экране хода."];
    const contractor = [
      `Площадка: ${MARKETPLACE_LABELS[source.brief.marketplace]}.`,
      ...marketProducts(source.brief).flatMap((item) => skuFactLines(item)),
      marketSiteCompare(source.brief),
      marketOtherCompare(source.brief),
      scenario.summary,
      scenario.remainderLabel,
    ];
    const record = ["Заказы за неделю.", "Комиссия, если кабинет её показал.", "Продвижение, если оно было."];
    return `<div class="screen corridor">
      ${nav(SHOP_STEPS, page)}
      ${marketBanner(source)}
      <header class="page-head"><h1>План</h1><p>Ход «${escapeHtml(move.title)}». Что сделать самому, что отдать тому, кто ведёт кабинет, и что записать.</p></header>
      <section class="block"><div class="block-head"><div><h2>Сами</h2></div></div><ul class="check">${self.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Подрядчику</h2></div></div>${planCopy("Текст тому, кто ведёт кабинет", contractor)}</section>
      <section class="block"><div class="block-head"><div><h2>Записать</h2></div></div><ul class="check">${record.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Черновик карточки</h2><p class="subhead">Собран из площадки и названных сумм каждого товара. Остаток он не заменяет.</p></div></div>${shopCardDrafts(source)}</section>
      ${usefulnessForm(source.usefulness)}
      <p><a class="btn" href="${appHref("/shop/week")}">К неделе</a></p>
    </div>`;
  }
  const ready = source.ready;
  const open = Boolean(ready?.skuCard && ready?.cabinet && ready?.orderLog);
  const decision = marketWeekDecision(source.brief, scenario.id);
  const weeks = (source.brief.weekCounts ?? [])
    .map((week, index) => {
      const orders = week.orders === undefined ? "заказы не названы" : `заказы: ${week.orders}`;
      const commission = week.commissionRub === undefined ? "комиссия не названа" : `комиссия ${formatRub(week.commissionRub)}`;
      const promo = week.promoRub === undefined ? "продвижение не названо" : `продвижение ${formatRub(week.promoRub)}`;
      return `<li><span>Запись ${index + 1}</span><span>${escapeHtml(`${orders}. ${commission}. ${promo}.`)} <button type="button" class="btn btn-ghost" data-drop-week="${index}">Убрать эту запись</button></span></li>`;
    })
    .join("");
  return `<div class="screen corridor">
    ${nav(SHOP_STEPS, page)}
    ${marketBanner(source)}
    <header class="page-head"><h1>Неделя</h1><p>Сначала готовность, потом запись фактов кабинета. Новый прогноз прибыли из записи не строится.</p></header>
    <form id="shop-ready" class="panel">
      <label class="ready-tick"><input type="checkbox" name="skuCard"${ready?.skuCard ? " checked" : ""} /> Карточка товара заполнена.</label>
      <label class="ready-tick"><input type="checkbox" name="cabinet"${ready?.cabinet ? " checked" : ""} /> Кабинет площадки открыт.</label>
      <label class="ready-tick"><input type="checkbox" name="orderLog"${ready?.orderLog ? " checked" : ""} /> Есть куда записать заказ и комиссию.</label>
      <button class="btn" type="submit">Сохранить готовность</button>
    </form>
    <p class="week-beside">${escapeHtml(launchLine(open, decision?.text ?? "Готовность есть. Можно смотреть кабинет и потом записать факты недели."))}</p>
    <form id="shop-week" class="panel">
      <label>Заказы за неделю<input name="orders" type="number" min="0" step="1" /></label>
      <label>Комиссия за неделю, ₽<input name="commissionRub" type="number" min="0" step="1" /></label>
      <label>Продвижение за неделю, ₽<input name="promoRub" type="number" min="0" step="1" /></label>
      <button class="btn" type="submit">Записать в бриф</button>
    </form>
    ${weeks ? `<section class="block"><div class="block-head"><div><h2>Записи</h2></div></div><ul class="check">${weeks}</ul></section>` : ""}
    <section class="block"><div class="block-head"><div><h2>Чтение</h2><p class="subhead">Запись рядом с названным продвижением и остатком. Остаток она не двигает.</p></div></div>${shopWeekReading(source)}</section>
    <p><a href="${appHref("/skills")}?from=shop">Навыки</a></p>
  </div>`;
}

export function renderDealPage(page: PageId, source: DealSource): string {
  const forecast = runDealBrief(source.brief);
  const scenario = dealScenario(source);
  const own = source.origin === "brief";
  if (page === "deal-start") {
    return `<div class="screen corridor">
      ${nav(DEAL_STEPS, page)}
      <header class="page-head"><h1>Кто вы</h1><p>Бюджет и срок. Цикл сделки и сумму проверки можно не знать. Пустое поле средней конверсией не заполняется.</p></header>
      <form id="deal-start" class="panel">
        <label>Бюджет в месяц, ₽<input name="monthlyBudgetRub" type="number" min="0" step="1" value="${own ? source.brief.monthlyBudgetRub : ""}" required /></label>
        <label>Срок, недели<input name="horizonWeeks" type="number" min="1" step="1" value="${own ? source.brief.horizonWeeks : ""}" required /></label>
        <label>Цикл сделки, недели<input name="dealCycleWeeks" type="number" min="1" step="1" value="${own ? moneyValue(source.brief.dealCycleWeeks) : ""}" placeholder="если знаете" /></label>
        <label>Сумма проверки, ₽<input name="testSpendRub" type="number" min="0" step="1" value="${own ? moneyValue(source.brief.testSpendRub) : ""}" placeholder="если уже решили" /></label>
        <button class="btn" type="submit">Дальше</button>
        <p id="error" role="alert"></p>
      </form>
      <p class="subhead"><a href="${appHref("/deal/now")}" id="open-deal-sample">Открыть пример B2B</a></p>
    </div>`;
  }
  if (page === "deal-now") {
    const picture = source.picture;
    return `<div class="screen corridor">
      ${nav(DEAL_STEPS, page)}
      ${dealBanner(source)}
      <header class="page-head"><h1>Что сейчас</h1><p>Связь заявки со сделкой можно не знать. Тогда её нет в расчёте.</p></header>
      <form id="deal-now" class="panel">
        <label>Заявки считаете?${pictureSelect("inquiriesCounted", picture?.inquiriesCounted)}</label>
        <label>CRM или таблица есть?${pictureSelect("crmReady", picture?.crmReady)}</label>
        <label>Связь заявки со сделкой знаете?${pictureSelect("dealLinkKnown", picture?.dealLinkKnown)}</label>
        <label>Текущий расход, ₽<input name="currentSpendRub" type="number" min="0" step="1" value="${moneyValue(source.brief.currentSpendRub)}" /></label>
        <label>Заявки, если считали<input name="currentInquiries" type="number" min="0" step="1" value="${moneyValue(source.brief.currentInquiries)}" /></label>
        <label>Сделки, если считали<input name="currentDeals" type="number" min="0" step="1" value="${moneyValue(source.brief.currentDeals)}" /></label>
        <label>Менеджер, который берёт заявку<input name="managerName" type="text" value="${escapeHtml(source.brief.managerName ?? "")}" placeholder="если знаете" /></label>
        <button class="btn" type="submit">Дальше</button>
      </form>
      <section id="deal-export" class="block"><div class="block-head"><div><h2>Выгрузка</h2><p class="subhead">Текст или CSV остаётся фактом CRM или таблицы. Сделки из файла не считаются.</p></div></div>
        ${dealExportHistory(source)}
        <form id="deal-export-paste" class="review-form"><label>Текст или CSV<textarea name="exportText" rows="4"></textarea></label><p id="deal-export-error"></p><button class="btn" type="submit">Записать факт</button></form>
      </section>
      <section class="block"><div class="block-head"><div><h2>Сейчас</h2></div></div>
        <ul class="check">
          <li><span>Заявки</span><span>${escapeHtml(pictureLabel(picture?.inquiriesCounted))}</span></li>
          <li><span>CRM</span><span>${escapeHtml(pictureLabel(picture?.crmReady))}</span></li>
          <li><span>Связь со сделкой</span><span>${escapeHtml(pictureLabel(picture?.dealLinkKnown))}</span></li>
          <li><span>Названные сделки</span><span>${source.brief.currentDeals === undefined ? "не названо" : String(source.brief.currentDeals)}</span></li>
          <li><span>Стоимость до сделки</span><span>${escapeHtml(dealCostToDeal(source.brief))}</span></li>
          <li><span>Менеджер</span><span>${source.brief.managerName ? escapeHtml(source.brief.managerName) : "не названо"}</span></li>
        </ul>
      </section>
    </div>`;
  }
  if (page === "deal-moves") {
    const why = forecast.warnings[0] ?? "В этом месяце решаем, запускать ли ограниченную проверку и какой потолок потерь оставить.";
    return `<div class="screen corridor">
      ${nav(DEAL_STEPS, page)}
      ${dealBanner(source)}
      <header class="page-head"><h1>Зачем и какой ход</h1><p>${escapeHtml(why)}</p></header>
      <div class="stack">${moveCards(dealMoves(source), scenario.id)}</div>
      <p><a class="btn" href="${appHref("/deal/plan")}">К плану</a></p>
    </div>`;
  }
  if (page === "deal-plan") {
    const move = dealMoves(source).find((item) => item.scenarioId === scenario.id) ?? dealMoves(source)[0]!;
    const self =
      scenario.id === "do_not_spend"
        ? ["Рекламу не запускаете.", "Записываете, откуда приходят заявки."]
        : ["Держите потолок выбранного хода.", "Одну неделю не считаете закрытой сделкой."];
    const contractor = [scenario.summary, scenario.resultLabel, ...forecast.warnings];
    const record = ["Расход за неделю.", "Новые заявки.", "Разговоры менеджера.", "Сделки, только если они уже случились."];
    return `<div class="screen corridor">
      ${nav(DEAL_STEPS, page)}
      ${dealBanner(source)}
      <header class="page-head"><h1>План</h1><p>Ход «${escapeHtml(move.title)}». Что сделать самому, что отдать подрядчику и что записать.</p></header>
      <section class="block"><div class="block-head"><div><h2>Сами</h2></div></div><ul class="check">${self.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Подрядчику</h2></div></div>${planCopy("Текст подрядчику", contractor)}</section>
      <section class="block"><div class="block-head"><div><h2>Записать</h2></div></div><ul class="check">${record.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Черновик письма</h2><p class="subhead">Собран из уже названных сумм. Сделку он не обещает.</p></div></div><p class="week-beside">${DRAFT} ${escapeHtml(dealLetterDraft(source))}</p></section>
      ${usefulnessForm(source.usefulness)}
      <p><a class="btn" href="${appHref("/deal/week")}">К неделе</a></p>
    </div>`;
  }
  const ready = source.ready;
  const open = Boolean(ready?.form && ready?.manager && ready?.inquiryLog);
  const decision = dealWeekDecision(source.brief, scenario.id);
  const weeks = (source.brief.weekCounts ?? [])
    .map((week, index) => {
      const spend = week.spendRub === undefined ? "расход не назван" : `расход ${formatRub(week.spendRub)}`;
      const inquiries = week.inquiries === undefined ? "заявки не названы" : `заявки: ${week.inquiries}`;
      const talks = week.talks === undefined ? "разговоры не названы" : `разговоры: ${week.talks}`;
      const taken = week.taken === undefined ? "до менеджера не названо" : `до менеджера: ${week.taken}`;
      const deals = week.deals === undefined ? "сделки не названы" : `сделки: ${week.deals}`;
      return `<li><span>Запись ${index + 1}</span><span>${escapeHtml(`${spend}. ${inquiries}. ${talks}. ${taken}. ${deals}.`)} <button type="button" class="btn btn-ghost" data-drop-week="${index}">Убрать эту запись</button></span></li>`;
    })
    .join("");
  return `<div class="screen corridor">
    ${nav(DEAL_STEPS, page)}
    ${dealBanner(source)}
    <header class="page-head"><h1>Неделя</h1><p>Неделя короче сделки. Запись не обещает следующую неделю и не закрывает цикл.</p></header>
    <form id="deal-ready" class="panel">
      <label class="ready-tick"><input type="checkbox" name="form"${ready?.form ? " checked" : ""} /> Форма заявки на сайте работает.</label>
      <label class="ready-tick"><input type="checkbox" name="manager"${ready?.manager ? " checked" : ""} /> Есть менеджер, который берёт заявку.</label>
      <label class="ready-tick"><input type="checkbox" name="inquiryLog"${ready?.inquiryLog ? " checked" : ""} /> Есть куда записать заявку и разговор.</label>
      <button class="btn" type="submit">Сохранить готовность</button>
    </form>
    <p class="week-beside">${escapeHtml(launchLine(open, decision?.text ?? "Готовность есть. Можно запускать проверку и потом записать заявки."))}</p>
    <form id="deal-week" class="panel">
      <label>Расход за неделю, ₽<input name="spendRub" type="number" min="0" step="1" /></label>
      <label>Заявки за неделю<input name="inquiries" type="number" min="0" step="1" /></label>
      <label>Разговоры менеджера<input name="talks" type="number" min="0" step="1" /></label>
      <label>Заявка дошла до менеджера<input name="taken" type="number" min="0" step="1" /></label>
      <label>Сделки, если уже были<input name="deals" type="number" min="0" step="1" /></label>
      <button class="btn" type="submit">Записать в бриф</button>
    </form>
    ${weeks ? `<section class="block"><div class="block-head"><div><h2>Записи</h2></div></div><ul class="check">${weeks}</ul></section>` : ""}
    <section class="block"><div class="block-head"><div><h2>Чтение</h2><p class="subhead">Запись рядом с названными заявками и разговорами. Сделку из расхода она не считает.</p></div></div>${dealWeekReading(source)}</section>
    <p><a href="${appHref("/skills")}?from=deal">Навыки</a></p>
  </div>`;
}
