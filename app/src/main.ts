import { MARKETPLACES, runBrief, runDealBrief, runMarketBrief, weekRecords, withoutDealWeek, withoutMarketWeek, withoutWeek } from "../../forecast/src/index.ts";
import type { DealBrief, DealScenarioId, DealWeek, LocalCategory, LocalForecast, MarketBrief, MarketOtherPlace, MarketScenarioId, Marketplace, MarketSku, MarketWeek, ScenarioId } from "../../forecast/src/index.ts";
import { briefFromForm, channelChoices, weekCountFromFields } from "./form.ts";
import type { BriefFormValues } from "./form.ts";
import { decodeFunnel, FUNNEL_KEY, scenarioBuiltEvent } from "./funnel.ts";
import { renderDocument, renderPass } from "./pages.ts";
import { appHref, isDealPage, isShopPage, pageFromPath } from "./routes.ts";
import type { NeighborCard, PictureAnswer, ReadyCheck, SituationPicture } from "./session.ts";
import { renderForecast, renderMeasure, renderPlan } from "./render.ts";
import { demoClientById } from "./demos.ts";
import { briefExports, briefSource, decodeSession, encodeSession, sampleSource, SESSION_KEY } from "./session.ts";
import type { ScreenSource } from "./session.ts";
import {
  DEAL_SESSION_KEY,
  MARKET_SESSION_KEY,
  dealSource,
  decodeDeal,
  decodeMarket,
  dealExports,
  marketExports,
  marketSource,
  sampleDealSource,
  sampleMarketSource,
} from "./segment-session.ts";
import type { DealPicture, DealReady, DealSource, MarketPicture, MarketReady, MarketSource } from "./segment-session.ts";

const app = document.querySelector<HTMLElement>("#app");

function readRaw(): string | null {
  try {
    const local = localStorage.getItem(SESSION_KEY);
    if (local) {
      return local;
    }
    const session = sessionStorage.getItem(SESSION_KEY);
    if (!session) {
      return null;
    }
    localStorage.setItem(SESSION_KEY, session);
    sessionStorage.removeItem(SESSION_KEY);
    return session;
  } catch {
    try {
      return sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }
}

function readSource(): ScreenSource {
  try {
    const saved = decodeSession(readRaw());
    return saved ? briefSource(saved) : sampleSource();
  } catch {
    return sampleSource();
  }
}

function writeSource(saved: Parameters<typeof encodeSession>[0]): void {
  const raw = encodeSession(saved);
  try {
    localStorage.setItem(SESSION_KEY, raw);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    sessionStorage.setItem(SESSION_KEY, raw);
  }
}

function forgetSource(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // The tab can still drop the session copy.
  }
  sessionStorage.removeItem(SESSION_KEY);
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key);
  } catch {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }
}

function writeStored(key: string, raw: string): void {
  try {
    localStorage.setItem(key, raw);
    sessionStorage.removeItem(key);
  } catch {
    sessionStorage.setItem(key, raw);
  }
}

function forgetStored(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // The tab can still drop the session copy.
  }
  sessionStorage.removeItem(key);
}

function readMarket(): MarketSource {
  const saved = decodeMarket(readStored(MARKET_SESSION_KEY));
  return saved ? marketSource(saved) : sampleMarketSource();
}

function readDeal(): DealSource {
  const saved = decodeDeal(readStored(DEAL_SESSION_KEY));
  return saved ? dealSource(saved) : sampleDealSource();
}

function writeMarket(saved: MarketSource): void {
  writeStored(MARKET_SESSION_KEY, JSON.stringify(saved));
}

function writeDeal(saved: DealSource): void {
  writeStored(DEAL_SESSION_KEY, JSON.stringify(saved));
}

function optionalInt(value: string): number | undefined {
  const text = value.trim();
  if (text === "") {
    return undefined;
  }
  const amount = Number(text);
  if (!Number.isInteger(amount)) {
    throw new Error("Нужно целое число. Пустое поле остаётся пустым.");
  }
  return amount;
}

function pictureAnswer(value: string): PictureAnswer | undefined {
  return value === "yes" || value === "no" ? value : undefined;
}

function kept(
  source: ScreenSource,
  patch: {
    brief?: ScreenSource["brief"];
    scenarioId?: ScreenSource["scenarioId"];
    origin?: ScreenSource["origin"];
    exportText?: string | null;
    exportTexts?: ScreenSource["exportTexts"] | null;
    usefulness?: ScreenSource["usefulness"];
    siteUrl?: string | null;
    picture?: ScreenSource["picture"] | null;
    ready?: ScreenSource["ready"] | null;
    neighbors?: ScreenSource["neighbors"] | null;
  },
): Parameters<typeof encodeSession>[0] {
  const exportTexts =
    patch.exportTexts === undefined ? source.exportTexts : patch.exportTexts && patch.exportTexts.length > 0 ? patch.exportTexts : undefined;
  const exportText =
    patch.exportText === undefined
      ? exportTexts?.at(-1) ?? source.exportText
      : patch.exportText ?? exportTexts?.at(-1);
  const usefulness = patch.usefulness === undefined ? source.usefulness : patch.usefulness;
  const siteUrl = patch.siteUrl === undefined ? source.siteUrl : patch.siteUrl ?? undefined;
  const picture = patch.picture === undefined ? source.picture : patch.picture ?? undefined;
  const ready = patch.ready === undefined ? source.ready : patch.ready ?? undefined;
  const neighbors = patch.neighbors === undefined ? source.neighbors : patch.neighbors ?? undefined;
  return {
    brief: patch.brief ?? source.brief,
    scenarioId: patch.scenarioId === undefined ? source.scenarioId : patch.scenarioId,
    origin: patch.origin ?? source.origin,
    ...(exportText ? { exportText } : {}),
    ...(exportTexts?.length ? { exportTexts } : {}),
    ...(usefulness ? { usefulness } : {}),
    ...(siteUrl ? { siteUrl } : {}),
    ...(picture ? { picture } : {}),
    ...(ready ? { ready } : {}),
    ...(neighbors ? { neighbors } : {}),
  };
}

function pictureFromForm(form: HTMLFormElement): SituationPicture | undefined {
  const data = new FormData(form);
  const read = (name: string): PictureAnswer | undefined => {
    const value = String(data.get(name) ?? "");
    return value === "yes" || value === "no" ? value : undefined;
  };
  const picture: SituationPicture = {};
  const maps = read("maps");
  const search = read("search");
  const ads = read("ads");
  const callsCounted = read("callsCounted");
  if (maps) {
    picture.maps = maps;
  }
  if (search) {
    picture.search = search;
  }
  if (ads) {
    picture.ads = ads;
  }
  if (callsCounted) {
    picture.callsCounted = callsCounted;
  }
  return Object.keys(picture).length > 0 ? picture : undefined;
}

function neighborsFromForm(form: HTMLFormElement): NeighborCard[] | undefined {
  const data = new FormData(form);
  const cards: NeighborCard[] = [];
  for (let index = 0; index < 3; index += 1) {
    const name = String(data.get(`neighborName${index}`) ?? "").trim();
    if (!name) {
      continue;
    }
    const siteUrl = String(data.get(`neighborUrl${index}`) ?? "").trim();
    cards.push(siteUrl ? { name, siteUrl } : { name });
  }
  return cards.length > 0 ? cards : undefined;
}

function readyFromForm(form: HTMLFormElement): ReadyCheck | undefined {
  const ready: ReadyCheck = {};
  if (form.querySelector<HTMLInputElement>("[name=card]")?.checked) {
    ready.card = true;
  }
  if (form.querySelector<HTMLInputElement>("[name=phone]")?.checked) {
    ready.phone = true;
  }
  if (form.querySelector<HTMLInputElement>("[name=callLog]")?.checked) {
    ready.callLog = true;
  }
  return Object.keys(ready).length > 0 ? ready : undefined;
}

function bindCorridor(): void {
  const start = document.querySelector<HTMLFormElement>("#corridor-start");
  if (start) {
    fillChannels(start);
    start.querySelector<HTMLSelectElement>("[name=category]")?.addEventListener("change", () => {
      fillChannels(start);
    });
  }
  start?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#error");
    if (error) {
      error.textContent = "";
    }
    try {
      const data = new FormData(start);
      const brief = briefFromForm(readValues(start));
      const source = readSource();
      const recorded = weekRecords(source.brief);
      if (recorded.length > 0 && source.origin === "brief") {
        brief.weekCounts = recorded;
      }
      const forecast = runBrief(brief);
      const scenario = forecast.scenarios.find((item) => item.id === "test_one_channel") ?? forecast.scenarios[0];
      if (!scenario) {
        throw new Error("В прогнозе нет сценария");
      }
      const siteUrl = String(data.get("siteUrl") ?? "").trim();
      if (source.origin === "sample") {
        writeSource({
          brief,
          scenarioId: scenario.id,
          origin: "brief",
          ...(siteUrl ? { siteUrl } : {}),
        });
      } else {
        writeSource(kept(source, { brief, scenarioId: scenario.id, origin: "brief", siteUrl: siteUrl || null }));
      }
      location.assign(appHref("/now"));
    } catch (caught) {
      if (error) {
        error.textContent = caught instanceof Error ? caught.message : "Не получилось сохранить";
      }
    }
  });

  document.querySelector("#open-sample")?.addEventListener("click", (event) => {
    event.preventDefault();
    writeSource({ brief: sampleSource().brief, scenarioId: "test_one_channel", origin: "sample" });
    location.assign(appHref("/now"));
  });

  const now = document.querySelector<HTMLFormElement>("#corridor-now");
  now?.addEventListener("submit", (event) => {
    event.preventDefault();
    writeSource(kept(readSource(), { picture: pictureFromForm(now) ?? null, neighbors: neighborsFromForm(now) ?? null }));
    location.assign(appHref("/moves"));
  });

  document.querySelectorAll<HTMLButtonElement>("[data-move]").forEach((button) => {
    button.addEventListener("click", () => {
      const scenarioId = button.dataset.move as ScenarioId;
      const source = readSource();
      const forecast = runBrief(source.brief);
      if (!forecast.scenarios.some((item) => item.id === scenarioId)) {
        return;
      }
      writeSource(kept(source, { scenarioId }));
      paint();
    });
  });

  const ready = document.querySelector<HTMLFormElement>("#corridor-ready");
  ready?.addEventListener("submit", (event) => {
    event.preventDefault();
    writeSource(kept(readSource(), { ready: readyFromForm(ready) ?? null }));
    paint();
  });
}

function otherPlaceFromForm(form: HTMLFormElement, brief: MarketBrief): MarketOtherPlace | undefined {
  const marketplace = String(new FormData(form).get("otherMarketplace") ?? "");
  if (!MARKETPLACES.includes(marketplace as Marketplace) || marketplace === brief.marketplace) {
    return undefined;
  }
  const sku = marketSkuFromForm(form, brief.otherPlace?.sku, "other");
  if (!sku) {
    return undefined;
  }
  return { marketplace: marketplace as Marketplace, sku };
}

function markScenarioBuilt(): void {
  const page = pageFromPath(location.pathname);
  if (page !== "moves" && page !== "shop-moves" && page !== "deal-moves") {
    return;
  }
  try {
    const previous = decodeFunnel(localStorage.getItem(FUNNEL_KEY) ?? sessionStorage.getItem(FUNNEL_KEY));
    const next = scenarioBuiltEvent(Date.now(), previous);
    localStorage.setItem(FUNNEL_KEY, JSON.stringify(next));
    sessionStorage.removeItem(FUNNEL_KEY);
  } catch {
    try {
      const previous = decodeFunnel(sessionStorage.getItem(FUNNEL_KEY));
      sessionStorage.setItem(FUNNEL_KEY, JSON.stringify(scenarioBuiltEvent(Date.now(), previous)));
    } catch {
      // The tab can still open the move without the event.
    }
  }
}

function marketSkuFromForm(form: HTMLFormElement, previous?: MarketSku, prefix = ""): MarketSku | undefined {
  const data = new FormData(form);
  const nameField = prefix ? `${prefix}Name` : "skuName";
  let name = String(data.get(nameField) ?? "").trim();
  const priceRub = optionalInt(String(data.get(prefix ? `${prefix}PriceRub` : "priceRub") ?? ""));
  const commissionRub = optionalInt(String(data.get(prefix ? `${prefix}CommissionRub` : "commissionRub") ?? ""));
  const logisticsRub = optionalInt(String(data.get(prefix ? `${prefix}LogisticsRub` : "logisticsRub") ?? ""));
  const costRub = optionalInt(String(data.get(prefix ? `${prefix}CostRub` : "costRub") ?? ""));
  const promoRub = optionalInt(String(data.get(prefix ? `${prefix}PromoRub` : "promoRub") ?? ""));
  if (!name && prefix === "site" && [priceRub, commissionRub, logisticsRub, costRub, promoRub].some((value) => value !== undefined)) {
    name = "Свой сайт";
  }
  if (!name) {
    return undefined;
  }
  const sku: MarketSku = { name };
  if (priceRub !== undefined) sku.priceRub = priceRub;
  else if (previous?.name === name && previous.priceRub !== undefined) sku.priceRub = previous.priceRub;
  if (commissionRub !== undefined) sku.commissionRub = commissionRub;
  else if (previous?.name === name && previous.commissionRub !== undefined) sku.commissionRub = previous.commissionRub;
  if (logisticsRub !== undefined) sku.logisticsRub = logisticsRub;
  else if (previous?.name === name && previous.logisticsRub !== undefined) sku.logisticsRub = previous.logisticsRub;
  if (costRub !== undefined) sku.costRub = costRub;
  else if (previous?.name === name && previous.costRub !== undefined) sku.costRub = previous.costRub;
  if (promoRub !== undefined) sku.promoRub = promoRub;
  else if (previous?.name === name && previous.promoRub !== undefined) sku.promoRub = previous.promoRub;
  return sku;
}

function marketPictureFromForm(form: HTMLFormElement): MarketPicture | undefined {
  const data = new FormData(form);
  const picture: MarketPicture = {};
  const exportReady = pictureAnswer(String(data.get("exportReady") ?? ""));
  const commissionKnown = pictureAnswer(String(data.get("commissionKnown") ?? ""));
  const promoKnown = pictureAnswer(String(data.get("promoKnown") ?? ""));
  const ordersCounted = pictureAnswer(String(data.get("ordersCounted") ?? ""));
  if (exportReady) picture.exportReady = exportReady;
  if (commissionKnown) picture.commissionKnown = commissionKnown;
  if (promoKnown) picture.promoKnown = promoKnown;
  if (ordersCounted) picture.ordersCounted = ordersCounted;
  return Object.keys(picture).length > 0 ? picture : undefined;
}

function dealPictureFromForm(form: HTMLFormElement): DealPicture | undefined {
  const data = new FormData(form);
  const picture: DealPicture = {};
  const inquiriesCounted = pictureAnswer(String(data.get("inquiriesCounted") ?? ""));
  const crmReady = pictureAnswer(String(data.get("crmReady") ?? ""));
  const dealLinkKnown = pictureAnswer(String(data.get("dealLinkKnown") ?? ""));
  if (inquiriesCounted) picture.inquiriesCounted = inquiriesCounted;
  if (crmReady) picture.crmReady = crmReady;
  if (dealLinkKnown) picture.dealLinkKnown = dealLinkKnown;
  return Object.keys(picture).length > 0 ? picture : undefined;
}

function marketReadyFromForm(form: HTMLFormElement): MarketReady | undefined {
  const ready: MarketReady = {};
  if (form.querySelector<HTMLInputElement>("[name=skuCard]")?.checked) ready.skuCard = true;
  if (form.querySelector<HTMLInputElement>("[name=cabinet]")?.checked) ready.cabinet = true;
  if (form.querySelector<HTMLInputElement>("[name=orderLog]")?.checked) ready.orderLog = true;
  return Object.keys(ready).length > 0 ? ready : undefined;
}

function dealReadyFromForm(form: HTMLFormElement): DealReady | undefined {
  const ready: DealReady = {};
  if (form.querySelector<HTMLInputElement>("[name=form]")?.checked) ready.form = true;
  if (form.querySelector<HTMLInputElement>("[name=manager]")?.checked) ready.manager = true;
  if (form.querySelector<HTMLInputElement>("[name=inquiryLog]")?.checked) ready.inquiryLog = true;
  return Object.keys(ready).length > 0 ? ready : undefined;
}

function bindSegments(): void {
  const shopStart = document.querySelector<HTMLFormElement>("#shop-start");
  shopStart?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#error");
    if (error) error.textContent = "";
    try {
      const data = new FormData(shopStart);
      const brief: MarketBrief = {
        marketplace: String(data.get("marketplace") ?? "") as Marketplace,
        monthlyBudgetRub: Number(data.get("monthlyBudgetRub")),
        horizonWeeks: Number(data.get("horizonWeeks")),
      };
      const skuName = String(data.get("skuName") ?? "").trim();
      const previous = readMarket();
      if (skuName) {
        brief.sku = previous.origin === "brief" && previous.brief.sku?.name === skuName ? { ...previous.brief.sku, name: skuName } : { name: skuName };
      }
      if (previous.origin === "brief" && previous.brief.weekCounts) {
        brief.weekCounts = previous.brief.weekCounts;
      }
      if (previous.origin === "brief" && previous.brief.moreSkus) {
        brief.moreSkus = previous.brief.moreSkus;
      }
      if (previous.origin === "brief" && previous.brief.ownSite) {
        brief.ownSite = previous.brief.ownSite;
      }
      if (previous.origin === "brief" && previous.brief.otherPlace) {
        brief.otherPlace = previous.brief.otherPlace;
      }
      const forecast = runMarketBrief(brief);
      writeMarket({
        brief,
        scenarioId: forecast.scenarios.find((item) => item.id === "keep_promo")?.id ?? forecast.scenarios[0]!.id,
        origin: "brief",
        ...(previous.origin === "brief" && previous.picture ? { picture: previous.picture } : {}),
        ...(previous.origin === "brief" && previous.ready ? { ready: previous.ready } : {}),
        ...(previous.origin === "brief" && previous.exportText ? { exportText: previous.exportText } : {}),
        ...(previous.origin === "brief" && previous.exportTexts ? { exportTexts: previous.exportTexts } : {}),
        ...(previous.origin === "brief" && previous.usefulness ? { usefulness: previous.usefulness } : {}),
      });
      location.assign(appHref("/shop/now"));
    } catch (caught) {
      if (error) error.textContent = caught instanceof Error ? caught.message : "Не получилось сохранить";
    }
  });

  document.querySelector("#open-shop-sample")?.addEventListener("click", (event) => {
    event.preventDefault();
    writeMarket(sampleMarketSource());
    location.assign(appHref("/shop/now"));
  });

  const shopNow = document.querySelector<HTMLFormElement>("#shop-now");
  shopNow?.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = readMarket();
    const sku = marketSkuFromForm(shopNow, source.brief.sku);
    const brief: MarketBrief = { ...source.brief };
    if (sku) brief.sku = sku;
    else delete brief.sku;
    const moreSkus = [marketSkuFromForm(shopNow, source.brief.moreSkus?.[0], "sku2"), marketSkuFromForm(shopNow, source.brief.moreSkus?.[1], "sku3")].filter(
      (item): item is MarketSku => Boolean(item),
    );
    if (moreSkus.length > 0) brief.moreSkus = moreSkus;
    else delete brief.moreSkus;
    const ownSite = marketSkuFromForm(shopNow, source.brief.ownSite, "site");
    if (ownSite) brief.ownSite = ownSite;
    else delete brief.ownSite;
    const otherPlace = otherPlaceFromForm(shopNow, source.brief);
    if (otherPlace) brief.otherPlace = otherPlace;
    else delete brief.otherPlace;
    const forecast = runMarketBrief(brief);
    const picture = marketPictureFromForm(shopNow);
    writeMarket({
      brief,
      scenarioId: forecast.scenarios.find((item) => item.id === source.scenarioId)?.id ?? forecast.scenarios.find((item) => item.id === "keep_promo")?.id ?? forecast.scenarios[0]!.id,
      origin: "brief",
      ...(picture ? { picture } : {}),
      ...(source.ready ? { ready: source.ready } : {}),
      ...(source.exportText ? { exportText: source.exportText } : {}),
      ...(source.exportTexts ? { exportTexts: source.exportTexts } : {}),
      ...(source.usefulness ? { usefulness: source.usefulness } : {}),
    });
    location.assign(appHref("/shop/moves"));
  });

  const dealStart = document.querySelector<HTMLFormElement>("#deal-start");
  dealStart?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#error");
    if (error) error.textContent = "";
    try {
      const data = new FormData(dealStart);
      const brief: DealBrief = {
        monthlyBudgetRub: Number(data.get("monthlyBudgetRub")),
        horizonWeeks: Number(data.get("horizonWeeks")),
      };
      const dealCycleWeeks = optionalInt(String(data.get("dealCycleWeeks") ?? ""));
      const testSpendRub = optionalInt(String(data.get("testSpendRub") ?? ""));
      if (dealCycleWeeks !== undefined) brief.dealCycleWeeks = dealCycleWeeks;
      if (testSpendRub !== undefined) brief.testSpendRub = testSpendRub;
      const previous = readDeal();
      if (previous.origin === "brief") {
        if (previous.brief.currentSpendRub !== undefined) brief.currentSpendRub = previous.brief.currentSpendRub;
        if (previous.brief.currentInquiries !== undefined) brief.currentInquiries = previous.brief.currentInquiries;
        if (previous.brief.currentDeals !== undefined) brief.currentDeals = previous.brief.currentDeals;
        if (previous.brief.weekCounts) brief.weekCounts = previous.brief.weekCounts;
        if (previous.brief.managerName) brief.managerName = previous.brief.managerName;
      }
      const forecast = runDealBrief(brief);
      writeDeal({
        brief,
        scenarioId: forecast.scenarios.find((item) => item.id === "test_one_channel")?.id ?? forecast.scenarios[0]!.id,
        origin: "brief",
        ...(previous.origin === "brief" && previous.picture ? { picture: previous.picture } : {}),
        ...(previous.origin === "brief" && previous.ready ? { ready: previous.ready } : {}),
        ...(previous.origin === "brief" && previous.exportText ? { exportText: previous.exportText } : {}),
        ...(previous.origin === "brief" && previous.exportTexts ? { exportTexts: previous.exportTexts } : {}),
        ...(previous.origin === "brief" && previous.usefulness ? { usefulness: previous.usefulness } : {}),
      });
      location.assign(appHref("/deal/now"));
    } catch (caught) {
      if (error) error.textContent = caught instanceof Error ? caught.message : "Не получилось сохранить";
    }
  });

  document.querySelector("#open-deal-sample")?.addEventListener("click", (event) => {
    event.preventDefault();
    writeDeal(sampleDealSource());
    location.assign(appHref("/deal/now"));
  });

  const dealNow = document.querySelector<HTMLFormElement>("#deal-now");
  dealNow?.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = readDeal();
    const data = new FormData(dealNow);
    const brief: DealBrief = { ...source.brief };
    const currentSpendRub = optionalInt(String(data.get("currentSpendRub") ?? ""));
    const currentInquiries = optionalInt(String(data.get("currentInquiries") ?? ""));
    const currentDeals = optionalInt(String(data.get("currentDeals") ?? ""));
    if (currentSpendRub === undefined) delete brief.currentSpendRub;
    else brief.currentSpendRub = currentSpendRub;
    if (currentInquiries === undefined) delete brief.currentInquiries;
    else brief.currentInquiries = currentInquiries;
    if (currentDeals === undefined) delete brief.currentDeals;
    else brief.currentDeals = currentDeals;
    const managerName = String(data.get("managerName") ?? "").trim();
    if (managerName) brief.managerName = managerName;
    else delete brief.managerName;
    const forecast = runDealBrief(brief);
    const picture = dealPictureFromForm(dealNow);
    writeDeal({
      brief,
      scenarioId: forecast.scenarios.find((item) => item.id === source.scenarioId)?.id ?? forecast.scenarios.find((item) => item.id === "test_one_channel")?.id ?? forecast.scenarios[0]!.id,
      origin: "brief",
      ...(picture ? { picture } : {}),
      ...(source.ready ? { ready: source.ready } : {}),
      ...(source.exportText ? { exportText: source.exportText } : {}),
      ...(source.exportTexts ? { exportTexts: source.exportTexts } : {}),
      ...(source.usefulness ? { usefulness: source.usefulness } : {}),
    });
    location.assign(appHref("/deal/moves"));
  });

  document.querySelectorAll<HTMLButtonElement>("[data-segment-move]").forEach((button) => {
    button.addEventListener("click", () => {
      const page = pageFromPath(location.pathname);
      if (isShopPage(page)) {
        const source = readMarket();
        const scenarioId = button.dataset.segmentMove as MarketScenarioId;
        if (!runMarketBrief(source.brief).scenarios.some((item) => item.id === scenarioId)) return;
        writeMarket({ ...source, scenarioId, origin: source.origin });
        paint();
        return;
      }
      if (isDealPage(page)) {
        const source = readDeal();
        const scenarioId = button.dataset.segmentMove as DealScenarioId;
        if (!runDealBrief(source.brief).scenarios.some((item) => item.id === scenarioId)) return;
        writeDeal({ ...source, scenarioId, origin: source.origin });
        paint();
      }
    });
  });

  const shopReady = document.querySelector<HTMLFormElement>("#shop-ready");
  shopReady?.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = readMarket();
    const ready = marketReadyFromForm(shopReady);
    writeMarket({ ...source, ...(ready ? { ready } : { ready: undefined }) });
    paint();
  });

  const dealReady = document.querySelector<HTMLFormElement>("#deal-ready");
  dealReady?.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = readDeal();
    const ready = dealReadyFromForm(dealReady);
    writeDeal({ ...source, ...(ready ? { ready } : { ready: undefined }) });
    paint();
  });

  const shopWeek = document.querySelector<HTMLFormElement>("#shop-week");
  shopWeek?.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = readMarket();
    const data = new FormData(shopWeek);
    const week: MarketWeek = {};
    const orders = optionalInt(String(data.get("orders") ?? ""));
    const commissionRub = optionalInt(String(data.get("commissionRub") ?? ""));
    const promoRub = optionalInt(String(data.get("promoRub") ?? ""));
    if (orders !== undefined) week.orders = orders;
    if (commissionRub !== undefined) week.commissionRub = commissionRub;
    if (promoRub !== undefined) week.promoRub = promoRub;
    const brief: MarketBrief = { ...source.brief, weekCounts: [...(source.brief.weekCounts ?? []), week] };
    runMarketBrief(brief);
    writeMarket({ ...source, brief, origin: "brief" });
    paint();
  });

  const dealWeek = document.querySelector<HTMLFormElement>("#deal-week");
  dealWeek?.addEventListener("submit", (event) => {
    event.preventDefault();
    const source = readDeal();
    const data = new FormData(dealWeek);
    const week: DealWeek = {};
    const spendRub = optionalInt(String(data.get("spendRub") ?? ""));
    const inquiries = optionalInt(String(data.get("inquiries") ?? ""));
    const talks = optionalInt(String(data.get("talks") ?? ""));
    const taken = optionalInt(String(data.get("taken") ?? ""));
    const deals = optionalInt(String(data.get("deals") ?? ""));
    if (spendRub !== undefined) week.spendRub = spendRub;
    if (inquiries !== undefined) week.inquiries = inquiries;
    if (talks !== undefined) week.talks = talks;
    if (taken !== undefined) week.taken = taken;
    if (deals !== undefined) week.deals = deals;
    const brief: DealBrief = { ...source.brief, weekCounts: [...(source.brief.weekCounts ?? []), week] };
    runDealBrief(brief);
    writeDeal({ ...source, brief, origin: "brief" });
    paint();
  });
}

function readValues(source: HTMLFormElement): BriefFormValues {
  const data = new FormData(source);
  const read = (name: keyof BriefFormValues) => String(data.get(name) ?? "");
  return {
    category: read("category"),
    monthlyBudgetRub: read("monthlyBudgetRub"),
    horizonWeeks: read("horizonWeeks"),
    city: read("city"),
    priceGroup: read("priceGroup"),
    currentChannel: read("currentChannel"),
    currentSpendRub: read("currentSpendRub"),
    currentCalls: read("currentCalls"),
    cabinetPriceRub: read("cabinetPriceRub"),
    cabinetTermDays: read("cabinetTermDays"),
  };
}

function fillChannels(form: HTMLFormElement): void {
  const category = form.querySelector<HTMLSelectElement>("[name=category]");
  const currentChannel = form.querySelector<HTMLSelectElement>("[name=currentChannel]");
  if (!category || !currentChannel) {
    return;
  }
  const previous = currentChannel.value;
  const choices = channelChoices(category.value as LocalCategory);
  currentChannel.replaceChildren(new Option("Нет", ""));
  for (const choice of choices) {
    currentChannel.add(new Option(choice.name, choice.key));
  }
  currentChannel.value = choices.some((choice) => choice.key === previous) ? previous : "";
}

function bindDemo(): void {
  const form = document.querySelector<HTMLFormElement>("#brief");
  const result = document.querySelector<HTMLElement>("#result");
  const plan = document.querySelector<HTMLElement>("#plan");
  const error = document.querySelector<HTMLElement>("#error");
  const category = form?.querySelector<HTMLSelectElement>("[name=category]");
  if (!form || !result || !plan || !error || !category) {
    return;
  }
  fillChannels(form);
  category.addEventListener("change", () => {
    fillChannels(form);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    error.textContent = "";
    plan.innerHTML = "";
    const sheet = document.querySelector<HTMLElement>("#sheet");
    if (sheet && !sheet.querySelector("#week-count")) {
      sheet.innerHTML = "";
    }
    try {
      const source = readSource();
      const brief = briefFromForm(readValues(form));
      const recorded = weekRecords(source.brief);
      if (recorded.length > 0) {
        brief.weekCounts = recorded;
      }
      const forecast = runBrief(brief);
      const scenario = forecast.scenarios.find((item) => item.id === "test_one_channel") ?? forecast.scenarios[0];
      if (!scenario) {
        throw new Error("В прогнозе нет сценария");
      }
      const saved = kept(source, { brief, scenarioId: scenario.id, origin: "brief" });
      writeSource(saved);
      result.innerHTML = renderForecast(forecast, scenario.id);
      bindChoices(result);
      showChosen(forecast, scenario.id);
      const nav = document.querySelector("nav.pass");
      if (nav) {
        nav.outerHTML = renderPass("demo", saved);
      }
    } catch (caught) {
      result.innerHTML = "";
      error.textContent = caught instanceof Error ? caught.message : "Не получилось посчитать";
    }
  });
}

function bindChoices(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>("[data-scenario]").forEach((button) => {
    button.addEventListener("click", () => {
      const scenarioId = button.dataset.scenario as ScenarioId;
      const source = readSource();
      const forecast = runBrief(source.brief);
      if (!forecast.scenarios.some((item) => item.id === scenarioId)) {
        return;
      }
      writeSource(kept(source, { scenarioId }));
      showChosen(forecast, scenarioId);
      const current = document.querySelector("#current-scenario");
      const chosen = forecast.scenarios.find((item) => item.id === scenarioId);
      if (current && chosen) {
        current.textContent = chosen.title;
      }
      document.querySelectorAll<HTMLButtonElement>("[data-scenario]").forEach((other) => {
        const active = other === button;
        other.textContent = active ? "Сейчас на экранах" : "Показать на экранах";
        other.classList.toggle("btn-ghost", !active);
        if (active) {
          other.setAttribute("aria-current", "true");
        } else {
          other.removeAttribute("aria-current");
        }
        other.closest("article")?.classList.toggle("is-chosen", active);
      });
    });
  });
}

function showChosen(forecast: LocalForecast, scenarioId: ScenarioId): void {
  const plan = document.querySelector<HTMLElement>("#plan");
  if (plan) {
    plan.innerHTML = renderPlan(forecast, scenarioId);
    bindCopy(plan);
    bindDrop(plan);
  }
  const sheet = document.querySelector<HTMLElement>("#sheet");
  if (sheet && !document.querySelector("#week-count")) {
    sheet.innerHTML = renderMeasure(forecast, scenarioId);
  }
}

function bindCopy(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>("[data-copy-plan]").forEach((button) => {
    button.addEventListener("click", async () => {
      const text = button.closest(".plan")?.querySelector(".plan-sheet")?.textContent ?? "";
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "Скопировано";
      } catch {
        button.textContent = "Выделите текст ниже";
      }
    });
  });
}

function withoutIndex<T>(items: readonly T[], index: number): T[] {
  return items.filter((_, itemIndex) => itemIndex !== index);
}

function bindDropExport(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>("[data-drop-export]").forEach((button) => {
    button.addEventListener("click", () => {
      const exportIndex = Number(button.dataset.dropExport);
      const page = pageFromPath(location.pathname);
      if (page === "shop-now") {
        const source = readMarket();
        const exportTexts = withoutIndex(marketExports(source), exportIndex);
        const latest = exportTexts.at(-1);
        writeMarket({
          ...source,
          origin: "brief",
          exportText: latest?.text,
          exportTexts: exportTexts.length > 0 ? exportTexts : undefined,
        });
        history.replaceState(null, "", `${location.pathname}${location.search}#shop-export`);
        paint();
        return;
      }
      if (page === "deal-now") {
        const source = readDeal();
        const exportTexts = withoutIndex(dealExports(source), exportIndex);
        writeDeal({
          ...source,
          origin: "brief",
          exportText: exportTexts.at(-1),
          exportTexts: exportTexts.length > 0 ? exportTexts : undefined,
        });
        history.replaceState(null, "", `${location.pathname}${location.search}#deal-export`);
        paint();
        return;
      }
      const source = readSource();
      const exportTexts = withoutIndex(briefExports(source), exportIndex);
      writeSource(kept(source, { exportText: exportTexts.at(-1) ?? null, exportTexts: exportTexts.length > 0 ? exportTexts : null }));
      history.replaceState(null, "", `${location.pathname}${location.search}#export`);
      paint();
    });
  });
}

function bindDrop(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>("[data-drop-week]").forEach((button) => {
    button.addEventListener("click", () => {
      const recordIndex = Number(button.dataset.dropWeek);
      const page = pageFromPath(location.pathname);
      if (page === "shop-week") {
        const source = readMarket();
        const brief = withoutMarketWeek(source.brief, recordIndex);
        runMarketBrief(brief);
        writeMarket({ ...source, brief, origin: "brief" });
        paint();
        return;
      }
      if (page === "deal-week") {
        const source = readDeal();
        const brief = withoutDealWeek(source.brief, recordIndex);
        runDealBrief(brief);
        writeDeal({ ...source, brief, origin: "brief" });
        paint();
        return;
      }
      const source = readSource();
      const brief = withoutWeek(source.brief, recordIndex);
      runBrief(brief);
      writeSource(kept(source, { brief }));
      history.replaceState(null, "", page === "week" ? appHref("/week") : `${location.pathname}${location.search}#plan`);
      paint();
    });
  });
}

function bindWeek(): void {
  const form = document.querySelector<HTMLFormElement>("#week-count");
  if (!form) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#week-error");
    if (error) {
      error.textContent = "";
    }
    try {
      const data = new FormData(form);
      const weekCount = weekCountFromFields({
        channel: String(data.get("weekChannel") ?? ""),
        spend: String(data.get("weekSpendRub") ?? ""),
        calls: String(data.get("weekCalls") ?? ""),
        planWeek: String(data.get("planWeek") ?? ""),
        callSource: String(data.get("callSource") ?? ""),
      });
      const source = readSource();
      const brief = { ...source.brief };
      if (!weekCount) {
        throw new Error("Назовите расход или число звонков. Пустое поле числом не заполняется.");
      }
      brief.weekCounts = [...weekRecords(brief), weekCount];
      delete brief.weekCount;
      runBrief(brief);
      writeSource(kept(source, { brief }));
      history.replaceState(null, "", pageFromPath(location.pathname) === "week" ? appHref("/week") : `${location.pathname}${location.search}#plan`);
      paint();
    } catch (caught) {
      if (error) {
        error.textContent = caught instanceof Error ? caught.message : "Не получилось записать";
      }
    }
  });
}

function bindDealExport(): void {
  const form = document.querySelector<HTMLFormElement>("#deal-export-paste");
  if (!form) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#deal-export-error");
    if (error) {
      error.textContent = "";
    }
    try {
      const text = String(new FormData(form).get("exportText") ?? "").trim();
      if (!text) {
        throw new Error("Пустая вставка фактом не становится.");
      }
      const source = readDeal();
      const exportTexts = [...dealExports(source), text];
      writeDeal({ ...source, exportText: text, exportTexts });
      history.replaceState(null, "", `${location.pathname}${location.search}#deal-export`);
      paint();
    } catch (caught) {
      if (error) {
        error.textContent = caught instanceof Error ? caught.message : "Не получилось записать";
      }
    }
  });
}

function bindShopExport(): void {
  const form = document.querySelector<HTMLFormElement>("#shop-export-paste");
  if (!form) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#shop-export-error");
    if (error) {
      error.textContent = "";
    }
    try {
      const text = String(new FormData(form).get("exportText") ?? "").trim();
      if (!text) {
        throw new Error("Пустая вставка фактом не становится.");
      }
      const source = readMarket();
      const exportTexts = [...marketExports(source), { text, marketplace: source.brief.marketplace }];
      writeMarket({ ...source, exportText: text, exportTexts });
      history.replaceState(null, "", `${location.pathname}${location.search}#shop-export`);
      paint();
    } catch (caught) {
      if (error) {
        error.textContent = caught instanceof Error ? caught.message : "Не получилось записать";
      }
    }
  });
}

function bindExport(): void {
  const form = document.querySelector<HTMLFormElement>("#export-paste");
  if (!form) {
    return;
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#export-error");
    if (error) {
      error.textContent = "";
    }
    try {
      const text = String(new FormData(form).get("exportText") ?? "").trim();
      if (!text) {
        throw new Error("Пустая вставка фактом не становится.");
      }
      const source = readSource();
      const exportTexts = [...briefExports(source), text];
      writeSource(kept(source, { exportText: text, exportTexts }));
      history.replaceState(null, "", `${location.pathname}${location.search}#export`);
      paint();
    } catch (caught) {
      if (error) {
        error.textContent = caught instanceof Error ? caught.message : "Не получилось записать";
      }
    }
  });
}

function readScore(button: Element): 1 | 2 | 3 | 4 | 5 | null {
  const score = Number(button.getAttribute("data-useful"));
  if (score === 1 || score === 2 || score === 3 || score === 4 || score === 5) {
    return score;
  }
  return null;
}

function bindUsefulness(): void {
  const box = document.querySelector("#usefulness");
  if (!box) {
    return;
  }
  box.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("button[data-useful]") : null;
    const score = button ? readScore(button) : null;
    if (!score) {
      return;
    }
    const page = pageFromPath(location.pathname);
    if (isShopPage(page)) {
      writeMarket({ ...readMarket(), usefulness: score });
    } else if (isDealPage(page)) {
      writeDeal({ ...readDeal(), usefulness: score });
    } else {
      writeSource(kept(readSource(), { usefulness: score }));
    }
    history.replaceState(null, "", `${location.pathname}${location.search}#useful`);
    paint();
  });
}

function bindHints(root: ParentNode): void {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>(".hint")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const id = button.getAttribute("aria-controls");
      const body = id ? document.getElementById(id) : null;
      if (!body) {
        return;
      }
      const willOpen = body.hasAttribute("hidden");
      for (const other of buttons) {
        const otherId = other.getAttribute("aria-controls");
        const otherBody = otherId ? document.getElementById(otherId) : null;
        if (!otherBody) {
          continue;
        }
        const stayOpen = willOpen && other === button;
        otherBody.toggleAttribute("hidden", !stayOpen);
        other.setAttribute("aria-expanded", stayOpen ? "true" : "false");
      }
    });
  }
}

interface AccountResult {
  data?: { user?: { email?: string | null } | null } | null;
  error?: { message?: string } | null;
}

function accountMessage(error: { message?: string } | null | undefined): string {
  const message = error?.message ?? "";
  if (/origin|trusted/i.test(message)) {
    return "Этот адрес ещё не разрешён для входа.";
  }
  if (/password|invalid|credential|user not found/i.test(message)) {
    return "Почта или пароль не подошли.";
  }
  return "Вход не сохранился. Попробуйте ещё раз.";
}

function userEmail(result: AccountResult): string {
  return result.data?.user?.email?.trim() ?? "";
}

function bindAccount(): void {
  const form = document.querySelector<HTMLFormElement>("#sign-in");
  const who = document.querySelector<HTMLElement>("#account-who");
  const error = document.querySelector<HTMLElement>("#account-error");
  const signUp = document.querySelector<HTMLButtonElement>("#sign-up");
  const signOut = document.querySelector<HTMLButtonElement>("#sign-out");
  if (!form || !who || !error || !signUp || !signOut) {
    return;
  }
  const fields = [...form.querySelectorAll<HTMLInputElement>("input")];
  const labels = [...form.querySelectorAll<HTMLLabelElement>("label")];
  const submit = form.querySelector<HTMLButtonElement>("[type=submit]");
  const clientUrl = import.meta.env.VITE_NEON_AUTH_URL;
  if (typeof clientUrl !== "string" || clientUrl.trim() === "") {
    who.textContent = "Вход ещё не подключён.";
    for (const field of fields) {
      field.disabled = true;
    }
    if (submit) {
      submit.disabled = true;
    }
    signUp.disabled = true;
    return;
  }
  void import("./account.ts").then(({ accountClient }) => {
    const client = accountClient();
    if (!client) {
      return;
    }
    const show = (email: string) => {
      const signedIn = email.length > 0;
      who.textContent = signedIn ? email : "Вход не выполнен.";
      for (const label of labels) {
        label.hidden = signedIn;
      }
      for (const field of fields) {
        field.hidden = signedIn;
        field.disabled = signedIn;
      }
      if (submit) {
        submit.hidden = signedIn;
      }
      signUp.hidden = signedIn;
      signOut.hidden = !signedIn;
      if (signedIn) {
        error.textContent = "";
      }
    };
    const read = () => {
      const data = new FormData(form);
      return {
        email: String(data.get("email") ?? "").trim(),
        password: String(data.get("password") ?? ""),
      };
    };
    void client.getSession().then((result: AccountResult) => {
      show(userEmail(result));
    }).catch(() => {
      error.textContent = accountMessage(null);
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      error.textContent = "";
      const { email, password } = read();
      void client.signIn.email({ email, password }).then((result: AccountResult) => {
        if (result.error) {
          error.textContent = accountMessage(result.error);
          return;
        }
        show(userEmail(result) || email);
        form.reset();
      }).catch(() => {
        error.textContent = accountMessage(null);
      });
    });
    signUp.addEventListener("click", () => {
      error.textContent = "";
      const { email, password } = read();
      if (!form.reportValidity()) {
        return;
      }
      const name = email.split("@")[0] || email;
      void client.signUp.email({ email, password, name }).then((result: AccountResult) => {
        if (result.error) {
          error.textContent = accountMessage(result.error);
          return;
        }
        show(userEmail(result) || email);
        form.reset();
      }).catch(() => {
        error.textContent = accountMessage(null);
      });
    });
    signOut.addEventListener("click", () => {
      error.textContent = "";
      void client.signOut().then(() => {
        show("");
      }).catch(() => {
        error.textContent = accountMessage(null);
      });
    });
  });
}

const TOUR_CAPTIONS = [
  "В точках меньше людей, а отчёт подрядчика не говорит, что делать дальше.",
  "Шесть ответов. Пустое поле числом не заполняется.",
  "Куда отдать бюджет месяца и сколько можно потерять.",
  "План на недели можно скопировать подрядчику.",
  "Через неделю запись сверяется с потолком и диапазоном. Прогноз от этого не пересчитывается.",
] as const;

const TOUR_MS = 2400;
let tourTimer = 0;

function showTourStep(tour: HTMLElement, step: number): void {
  const frames = [...tour.querySelectorAll<HTMLElement>(".tour-frame")];
  const tabs = [...tour.querySelectorAll<HTMLButtonElement>("[data-tour]")];
  const caption = tour.querySelector("#tour-caption");
  const next = ((step % frames.length) + frames.length) % frames.length;
  tour.dataset.step = String(next);
  frames.forEach((frame, index) => {
    frame.hidden = index !== next;
  });
  tabs.forEach((tab, index) => {
    const on = index === next;
    tab.setAttribute("aria-selected", on ? "true" : "false");
    tab.classList.toggle("is-on", on);
  });
  if (caption) {
    caption.textContent = TOUR_CAPTIONS[next] ?? "";
  }
  const bar = tour.querySelector<HTMLElement>(".tour-progress i");
  if (bar) {
    bar.style.animation = "none";
    void bar.offsetWidth;
    bar.style.animation = "";
  }
}

function bindTour(): void {
  window.clearInterval(tourTimer);
  tourTimer = 0;
  const tour = document.querySelector<HTMLElement>(".tour");
  if (!tour) {
    return;
  }
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  showTourStep(tour, reduce ? 2 : 0);
  const paused = () => tour.matches(":hover") || tour.contains(document.activeElement);
  const play = () => {
    window.clearInterval(tourTimer);
    tourTimer = window.setInterval(() => {
      if (!paused()) {
        showTourStep(tour, Number(tour.dataset.step ?? "0") + 1);
      }
    }, TOUR_MS);
  };
  tour.querySelectorAll<HTMLButtonElement>("[data-tour]").forEach((tab) => {
    tab.addEventListener("click", () => {
      showTourStep(tour, Number(tab.dataset.tour));
      if (!reduce) {
        play();
      }
    });
  });
  if (reduce) {
    return;
  }
  play();
}

function paint(): void {
  if (!app) {
    return;
  }
  const requested = demoClientById(new URLSearchParams(location.search).get("demo"));
  if (requested) {
    const forecast = runBrief(requested.brief);
    const scenario = forecast.scenarios.find((item) => item.id === "test_one_channel") ?? forecast.scenarios[0];
    if (scenario) {
      writeSource({ brief: requested.brief, scenarioId: scenario.id, origin: "sample" });
      history.replaceState(null, "", `${location.pathname}${location.hash}`);
    }
  }
  app.innerHTML = renderDocument(location.pathname, readSource(), readMarket(), readDeal(), location.search);
  markScenarioBuilt();
  bindDemo();
  bindCorridor();
  bindSegments();
  bindChoices(document);
  bindCopy(document);
  bindDrop(document);
  bindDropExport(document);
  bindWeek();
  bindExport();
  bindShopExport();
  bindDealExport();
  bindUsefulness();
  bindHints(document);
  bindAccount();
  bindTour();
  document.querySelector("#forget-brief")?.addEventListener("click", () => {
    const page = pageFromPath(location.pathname);
    if (isShopPage(page)) {
      forgetStored(MARKET_SESSION_KEY);
    } else if (isDealPage(page)) {
      forgetStored(DEAL_SESSION_KEY);
    } else {
      forgetSource();
    }
    paint();
  });
  const target = location.hash.replace(/^#/, "");
  if (target) {
    document.getElementById(target)?.scrollIntoView();
  }
}

paint();
