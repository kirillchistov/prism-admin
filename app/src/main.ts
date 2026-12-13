import { runBrief, weekRecords, withoutWeek } from "../../forecast/src/index.ts";
import type { LocalCategory, LocalForecast, ScenarioId } from "../../forecast/src/index.ts";
import { briefFromForm, channelChoices, weekCountFromFields } from "./form.ts";
import type { BriefFormValues } from "./form.ts";
import { renderDocument, renderPass } from "./pages.ts";
import { renderForecast, renderMeasure, renderPlan } from "./render.ts";
import { demoClientById } from "./demos.ts";
import { briefSource, decodeSession, encodeSession, sampleSource, SESSION_KEY } from "./session.ts";
import type { ScreenSource } from "./session.ts";

const app = document.querySelector<HTMLElement>("#app");

function readSource(): ScreenSource {
  try {
    const saved = decodeSession(sessionStorage.getItem(SESSION_KEY));
    return saved ? briefSource(saved) : sampleSource();
  } catch {
    return sampleSource();
  }
}

function writeSource(saved: Parameters<typeof encodeSession>[0]): void {
  sessionStorage.setItem(SESSION_KEY, encodeSession(saved));
}

function kept(source: ScreenSource, patch: { brief?: ScreenSource["brief"]; scenarioId?: ScreenSource["scenarioId"]; origin?: ScreenSource["origin"]; exportText?: string | null }): Parameters<typeof encodeSession>[0] {
  const exportText = patch.exportText === undefined ? source.exportText : patch.exportText ?? undefined;
  return {
    brief: patch.brief ?? source.brief,
    scenarioId: patch.scenarioId === undefined ? source.scenarioId : patch.scenarioId,
    origin: patch.origin ?? source.origin,
    ...(exportText ? { exportText } : {}),
  };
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
      history.replaceState(null, "", `${location.pathname}${location.search}#plan`);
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
      history.replaceState(null, "", `${location.pathname}${location.search}#plan`);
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
  bindChoices(document);
  bindCopy(document);
  bindDrop(document);
  bindWeek();
  bindExport();
  bindHints(document);
  document.querySelector("#forget-brief")?.addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    paint();
  });
  const target = location.hash.replace(/^#/, "");
  if (target) {
    document.getElementById(target)?.scrollIntoView();
  }
}

paint();
