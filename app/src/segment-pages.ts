import {
  formatRub,
  MARKETPLACE_LABELS,
  runDealBrief,
  runMarketBrief,
} from "../../forecast/src/index.ts";
import type { DealScenario, DealScenarioId, MarketScenario, MarketScenarioId } from "../../forecast/src/index.ts";
import { pictureLabel } from "./corridor.ts";
import { appHref } from "./routes.ts";
import type { PageId } from "./routes.ts";
import type { DealSource, MarketSource } from "./segment-session.ts";
import type { PictureAnswer } from "./session.ts";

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
      note: "Сделку из большей суммы не обещаем.",
    },
  ];
}

function moveCards<Id extends string>(moves: SegmentMove<Id>[], chosenId: string | null): string {
  return moves
    .map((move) => {
      const chosen = move.available && move.scenarioId === chosenId;
      const figures = move.available
        ? `<p>Уходит ${escapeHtml(formatRub(move.spendRub ?? 0))}. Остаётся ${escapeHtml(formatRub(move.unspentRub ?? 0))}. Потолок потерь ${escapeHtml(formatRub(move.ceilingRub ?? 0))}.</p><p>${escapeHtml(move.resultLabel)}</p>`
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
        <button class="btn" type="submit">Дальше</button>
      </form>
      <section class="block"><div class="block-head"><div><h2>Сейчас</h2></div></div>
        <ul class="check">
          <li><span>Выгрузка</span><span>${escapeHtml(pictureLabel(picture?.exportReady))}</span></li>
          <li><span>Комиссия</span><span>${escapeHtml(pictureLabel(picture?.commissionKnown))}</span></li>
          <li><span>Продвижение</span><span>${escapeHtml(pictureLabel(picture?.promoKnown))}</span></li>
          <li><span>Заказы</span><span>${escapeHtml(pictureLabel(picture?.ordersCounted))}</span></li>
          <li><span>Остаток</span><span>${escapeHtml(forecast.remainderRub === null ? "не назван" : formatRub(forecast.remainderRub))}</span></li>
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
      <p><a class="btn" href="${appHref("/shop/plan")}">К плану</a></p>
    </div>`;
  }
  if (page === "shop-plan") {
    const move = marketMoves(source).find((item) => item.scenarioId === scenario.id) ?? marketMoves(source)[0]!;
    const self =
      scenario.id === "do_not_promote" || scenario.id === "cut_promo"
        ? ["Ставку продвижения не поднимаете.", "Сверяете названные суммы товара с кабинетом."]
        : ["Оставляете названную ставку.", "Другие товары в этот ход не добавляете."];
    const contractor = [
      `Площадка: ${MARKETPLACE_LABELS[source.brief.marketplace]}.`,
      scenario.summary,
      scenario.remainderLabel,
    ];
    const record = ["Заказы за неделю.", "Комиссия, если кабинет её показал.", "Продвижение, если оно было."];
    return `<div class="screen corridor">
      ${nav(SHOP_STEPS, page)}
      ${marketBanner(source)}
      <header class="page-head"><h1>План</h1><p>Ход «${escapeHtml(move.title)}». Что сделать самому, что отдать тому, кто ведёт кабинет, и что записать.</p></header>
      <section class="block"><div class="block-head"><div><h2>Сами</h2></div></div><ul class="check">${self.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Подрядчику</h2></div></div><ul class="check">${contractor.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Записать</h2></div></div><ul class="check">${record.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <p><a class="btn" href="${appHref("/shop/week")}">К неделе</a></p>
    </div>`;
  }
  const ready = source.ready;
  const open = Boolean(ready?.skuCard && ready?.cabinet && ready?.orderLog);
  const weeks = (source.brief.weekCounts ?? [])
    .map((week, index) => {
      const orders = week.orders === undefined ? "заказы не названы" : `заказы: ${week.orders}`;
      const commission = week.commissionRub === undefined ? "комиссия не названа" : `комиссия ${formatRub(week.commissionRub)}`;
      const promo = week.promoRub === undefined ? "продвижение не названо" : `продвижение ${formatRub(week.promoRub)}`;
      return `<li><span>Запись ${index + 1}</span><span>${escapeHtml(`${orders}. ${commission}. ${promo}.`)}</span></li>`;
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
    <p class="week-beside">${escapeHtml(launchLine(open, "Готовность есть. Можно смотреть кабинет и потом записать факты недели."))}</p>
    <form id="shop-week" class="panel">
      <label>Заказы за неделю<input name="orders" type="number" min="0" step="1" /></label>
      <label>Комиссия за неделю, ₽<input name="commissionRub" type="number" min="0" step="1" /></label>
      <label>Продвижение за неделю, ₽<input name="promoRub" type="number" min="0" step="1" /></label>
      <button class="btn" type="submit">Записать в бриф</button>
    </form>
    ${weeks ? `<section class="block"><div class="block-head"><div><h2>Записи</h2></div></div><ul class="check">${weeks}</ul></section>` : ""}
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
        <button class="btn" type="submit">Дальше</button>
      </form>
      <section class="block"><div class="block-head"><div><h2>Сейчас</h2></div></div>
        <ul class="check">
          <li><span>Заявки</span><span>${escapeHtml(pictureLabel(picture?.inquiriesCounted))}</span></li>
          <li><span>CRM</span><span>${escapeHtml(pictureLabel(picture?.crmReady))}</span></li>
          <li><span>Связь со сделкой</span><span>${escapeHtml(pictureLabel(picture?.dealLinkKnown))}</span></li>
          <li><span>Названные сделки</span><span>${source.brief.currentDeals === undefined ? "не названо" : String(source.brief.currentDeals)}</span></li>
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
      <section class="block"><div class="block-head"><div><h2>Подрядчику</h2></div></div><ul class="check">${contractor.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <section class="block"><div class="block-head"><div><h2>Записать</h2></div></div><ul class="check">${record.map((line) => `<li><span>${escapeHtml(line)}</span></li>`).join("")}</ul></section>
      <p><a class="btn" href="${appHref("/deal/week")}">К неделе</a></p>
    </div>`;
  }
  const ready = source.ready;
  const open = Boolean(ready?.form && ready?.manager && ready?.inquiryLog);
  const weeks = (source.brief.weekCounts ?? [])
    .map((week, index) => {
      const spend = week.spendRub === undefined ? "расход не назван" : `расход ${formatRub(week.spendRub)}`;
      const inquiries = week.inquiries === undefined ? "заявки не названы" : `заявки: ${week.inquiries}`;
      const talks = week.talks === undefined ? "разговоры не названы" : `разговоры: ${week.talks}`;
      const deals = week.deals === undefined ? "сделки не названы" : `сделки: ${week.deals}`;
      return `<li><span>Запись ${index + 1}</span><span>${escapeHtml(`${spend}. ${inquiries}. ${talks}. ${deals}.`)}</span></li>`;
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
    <p class="week-beside">${escapeHtml(launchLine(open, "Готовность есть. Можно запускать проверку и потом записать заявки."))}</p>
    <form id="deal-week" class="panel">
      <label>Расход за неделю, ₽<input name="spendRub" type="number" min="0" step="1" /></label>
      <label>Заявки за неделю<input name="inquiries" type="number" min="0" step="1" /></label>
      <label>Разговоры менеджера<input name="talks" type="number" min="0" step="1" /></label>
      <label>Сделки, если уже были<input name="deals" type="number" min="0" step="1" /></label>
      <button class="btn" type="submit">Записать в бриф</button>
    </form>
    ${weeks ? `<section class="block"><div class="block-head"><div><h2>Записи</h2></div></div><ul class="check">${weeks}</ul></section>` : ""}
  </div>`;
}
