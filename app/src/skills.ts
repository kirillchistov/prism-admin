export type SkillStatus = "ready" | "next";

export interface SkillLink {
  label: string;
  path: "/profile" | "/demo" | "/advisor" | "/report" | "/analytics";
}

export interface CatalogSkill {
  id: string;
  title: string;
  wave: 0 | 1;
  status: SkillStatus;
  note: string;
  links: readonly SkillLink[];
}

export const SKILL_CATALOG: readonly CatalogSkill[] = [
  {
    id: "owner-context",
    title: "Контекст собственника",
    wave: 0,
    status: "ready",
    note: "Шесть ответов брифа и выбранный сценарий.",
    links: [
      { label: "Профиль", path: "/profile" },
      { label: "Бриф", path: "/demo" },
    ],
  },
  {
    id: "evidence",
    title: "Метка у цифры",
    wave: 0,
    status: "ready",
    note: "Площадки выбранного сценария и метка у каждой цифры.",
    links: [{ label: "Разбор", path: "/advisor" }],
  },
  {
    id: "week-sheet",
    title: "Лист, чтение и текст подрядчику",
    wave: 0,
    status: "ready",
    note: "Запись недели, строка чтения и текст, который можно отдать.",
    links: [{ label: "Недельный отчёт", path: "/report" }],
  },
  {
    id: "channel-floors",
    title: "Пороги площадок",
    wave: 0,
    status: "ready",
    note: "Порог читаемого теста для категории брифа.",
    links: [{ label: "Трафик", path: "/analytics" }],
  },
  {
    id: "card-checklist",
    title: "Карточка Яндекс Бизнеса и 2ГИС",
    wave: 1,
    status: "next",
    note: "Имя следующей волны. Экран для него ещё не открыт.",
    links: [],
  },
  {
    id: "ads-marking",
    title: "Маркировка рекламы",
    wave: 1,
    status: "next",
    note: "Имя следующей волны. Экран для него ещё не открыт.",
    links: [],
  },
  {
    id: "reviews",
    title: "Ответ на отзыв",
    wave: 1,
    status: "next",
    note: "Имя следующей волны. Экран для него ещё не открыт.",
    links: [],
  },
];

export function skillsByStatus(status: SkillStatus): readonly CatalogSkill[] {
  return SKILL_CATALOG.filter((skill) => skill.status === status);
}
