import { runBrief, weekRecords, withoutWeek } from "../../forecast/src/index.ts";
import type { LocalCategory, LocalForecast, ScenarioId } from "../../forecast/src/index.ts";
import { briefFromForm, channelChoices, weekCountFromFields } from "./form.ts";
import type { BriefFormValues } from "./form.ts";
import { renderDocument, renderPass } from "./pages.ts";
import { appHref, pageFromPath } from "./routes.ts";
import type { NeighborCard, PictureAnswer, ReadyCheck, SituationPicture } from "./session.ts";
import { renderForecast, renderMeasure, renderPlan } from "./render.ts";
import { demoClientById } from "./demos.ts";
import { briefSource, decodeSession, encodeSession, sampleSource, SESSION_KEY } from "./session.ts";
import type { ScreenSource } from "./session.ts";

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

function kept(
  source: ScreenSource,
  patch: {
    brief?: ScreenSource["brief"];
    scenarioId?: ScreenSource["scenarioId"];
    origin?: ScreenSource["origin"];
    exportText?: string | null;
    usefulness?: ScreenSource["usefulness"];
    siteUrl?: string | null;
    picture?: ScreenSource["picture"] | null;
    ready?: ScreenSource["ready"] | null;
    neighbors?: ScreenSource["neighbors"] | null;
  },
): Parameters<typeof encodeSession>[0] {
  const exportText = patch.exportText === undefined ? source.exportText : patch.exportText ?? undefined;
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
  start?.addEventListener("submit", (event) => {
    event.preventDefault();
    const error = document.querySelector("#error");
    if (error) {
      error.textContent = "";
    }
    try {
      const data = new FormData(start);
      const brief = briefFromForm({
        category: String(data.get("category") ?? ""),
        monthlyBudgetRub: String(data.get("monthlyBudgetRub") ?? ""),
        horizonWeeks: String(data.get("horizonWeeks") ?? ""),
        priceGroup: "",
        currentChannel: "",
        currentSpendRub: "",
        currentCalls: "",
        cabinetPriceRub: "",
        cabinetTermDays: "",
      });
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

function readValues(source: HTMLFormElement): BriefFormValues {
  const data = new FormData(source);
  const read = (name: keyof BriefFormValues) => String(data.get(name) ?? "");
  return {
    category: read("category"),
    monthlyBudgetRub: read("monthlyBudgetRub"),
    horizonWeeks: read("horizonWeeks"),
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

function bindDrop(root: ParentNode): void {
  root.querySelectorAll<HTMLButtonElement>("[data-drop-week]").forEach((button) => {
    button.addEventListener("click", () => {
      const recordIndex = Number(button.dataset.dropWeek);
      const source = readSource();
      const brief = withoutWeek(source.brief, recordIndex);
      runBrief(brief);
      writeSource(kept(source, { brief }));
      history.replaceState(null, "", pageFromPath(location.pathname) === "week" ? appHref("/week") : `${location.pathname}${location.search}#plan`);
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
      writeSource(kept(readSource(), { exportText: text }));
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
    writeSource(kept(readSource(), { usefulness: score }));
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
  app.innerHTML = renderDocument(location.pathname, readSource());
  bindDemo();
  bindCorridor();
  bindChoices(document);
  bindCopy(document);
  bindDrop(document);
  bindWeek();
  bindExport();
  bindUsefulness();
  bindHints(document);
  bindAccount();
  bindTour();
  document.querySelector("#forget-brief")?.addEventListener("click", () => {
    forgetSource();
    paint();
  });
  const target = location.hash.replace(/^#/, "");
  if (target) {
    document.getElementById(target)?.scrollIntoView();
  }
}

paint();
