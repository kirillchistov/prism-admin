import { runBrief } from "../../forecast/src/index.ts";
import type { LocalCategory, ScenarioId } from "../../forecast/src/index.ts";
import { briefFromForm, channelChoices } from "./form.ts";
import type { BriefFormValues } from "./form.ts";
import { renderDocument } from "./pages.ts";
import { renderForecast, renderPlan } from "./render.ts";

const app = document.querySelector<HTMLElement>("#app");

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
    try {
      const forecast = runBrief(briefFromForm(readValues(form)));
      result.innerHTML = renderForecast(forecast);
      result.querySelectorAll<HTMLButtonElement>("[data-scenario]").forEach((button) => {
        button.addEventListener("click", () => {
          const scenarioId = button.dataset.scenario as ScenarioId;
          plan.innerHTML = renderPlan(forecast, scenarioId);
        });
      });
    } catch (caught) {
      result.innerHTML = "";
      error.textContent = caught instanceof Error ? caught.message : "Не получилось посчитать";
    }
  });
}

function paint(): void {
  if (!app) {
    return;
  }
  app.innerHTML = renderDocument(location.pathname);
  bindDemo();
}

paint();
