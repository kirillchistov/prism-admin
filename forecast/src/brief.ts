import { buildLocalForecast } from "./scenarios.ts";
import type { LocalBrief, LocalCategory, LocalForecast } from "./types.ts";
import { LOCAL_CATEGORIES } from "./types.ts";

export const CATEGORY_LABELS: Record<LocalCategory, string> = {
  optics: "Оптика",
  clinic: "Клиника",
  autoservice: "Автосервис",
  fitness: "Фитнес",
};

export interface BriefQuestion {
  id: keyof LocalBrief;
  required: boolean;
  prompt: string;
}

/** Only fields the forecast reads. A question that does not change the result does not belong here. */
export const BRIEF_QUESTIONS: readonly BriefQuestion[] = [
  {
    id: "category",
    required: true,
    prompt: "Что за точки: оптика, клиника, автосервис или фитнес?",
  },
  {
    id: "monthlyBudgetRub",
    required: true,
    prompt: "Сколько рублей в месяц готовы потратить на рекламу? Целое число.",
  },
  {
    id: "horizonWeeks",
    required: true,
    prompt: "На сколько недель смотрим исход? Целое число, демо считает не дальше 12.",
  },
  {
    id: "currentChannels",
    required: false,
    prompt: "Где уже тратите и сколько было звонков, если их считали?",
  },
  {
    id: "mapsCabinet",
    required: false,
    prompt: "Какую сумму и срок показал кабинет Яндекс Бизнеса, если показывал?",
  },
  {
    id: "twogis",
    required: false,
    prompt: "Какой город и какая ценовая группа 2ГИС, если они известны?",
  },
];

export function runBrief(answers: LocalBrief): LocalForecast {
  return buildLocalForecast(answers);
}

export function briefCoversEveryCategory(): boolean {
  return LOCAL_CATEGORIES.every((category) => CATEGORY_LABELS[category].length > 0);
}
