import { runBrief } from "../../forecast/src/index.ts";
import type { LocalCategory, ScenarioId } from "../../forecast/src/index.ts";
import { briefFromForm, channelChoices } from "./form.ts";
import type { BriefFormValues } from "./form.ts";
import { renderForecast, renderPlan } from "./render.ts";

const form = document.querySelector<HTMLFormElement>("#brief");
const result = document.querySelector<HTMLElement>("#result");
const plan = document.querySelector<HTMLElement>("#plan");
const error = document.querySelector<HTMLElement>("#error");
const category = form?.querySelector<HTMLSelectElement>("[name=category]");
const currentChannel = form?.querySelector<HTMLSelectElement>("[name=currentChannel]");

function fillChannels(nextCategory: LocalCategory): void {
  if (!currentChannel) {
    return;
  }
  const previous = currentChannel.value;
  const choices = channelChoices(nextCategory);
  currentChannel.replaceChildren(new Option("Нет", ""));
  for (const choice of choices) {
    currentChannel.add(new Option(choice.name, choice.key));
  }
  currentChannel.value = choices.some((choice) => choice.key === previous) ? previous : "";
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

if (category) {
  fillChannels(category.value as LocalCategory);
  category.addEventListener("change", () => {
    fillChannels(category.value as LocalCategory);
  });
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form || !result || !plan || !error) {
    return;
  }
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
