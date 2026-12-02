import { runBrief } from "../../forecast/src/index.ts";
import type { LocalBrief, LocalCategory, ScenarioId, TwogisPriceGroup } from "../../forecast/src/index.ts";
import { renderForecast, renderPlan } from "./render.ts";

const form = document.querySelector<HTMLFormElement>("#brief");
const result = document.querySelector<HTMLElement>("#result");
const plan = document.querySelector<HTMLElement>("#plan");
const error = document.querySelector<HTMLElement>("#error");

function readBrief(form: HTMLFormElement): LocalBrief {
  const data = new FormData(form);
  const category = String(data.get("category")) as LocalCategory;
  const monthlyBudgetRub = Number(data.get("monthlyBudgetRub"));
  const horizonWeeks = Number(data.get("horizonWeeks"));
  const priceGroup = String(data.get("priceGroup"));
  const brief: LocalBrief = { category, monthlyBudgetRub, horizonWeeks };
  if (priceGroup !== "") {
    brief.twogis = { city: "moscow", priceGroup: Number(priceGroup) as TwogisPriceGroup };
  }
  return brief;
}

form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form || !result || !plan || !error) {
    return;
  }
  error.textContent = "";
  plan.innerHTML = "";
  try {
    const forecast = runBrief(readBrief(form));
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
