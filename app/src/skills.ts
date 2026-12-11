export type SkillStatus = "ready" | "next";

export interface SkillLink {
  label: string;
  path: "/profile" | "/demo" | "/advisor" | "/report" | "/analytics" | "/competitors" | "/content";
  hash?: "card" | "marking" | "review" | "explain" | "export" | "read";
}

export interface CatalogSkill {
  id: string;
  title: string;
  wave: 0 | 1 | 2 | 3 | 4;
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
    status: "ready",
    note: "Поля карточки и уже заведённые источники. Новой суммы здесь нет.",
    links: [{ label: "Конкуренты", path: "/competitors", hash: "card" }],
  },
  {
    id: "ads-marking",
    title: "Маркировка рекламы",
    wave: 1,
    status: "ready",
    note: "Напоминание. Текст объявления этот экран не готовит.",
    links: [{ label: "Контент", path: "/content", hash: "marking" }],
  },
  {
    id: "reviews",
    title: "Ответ на отзыв",
    wave: 1,
    status: "ready",
    note: "Пустое поле ответа. Целевой оценки нет.",
    links: [{ label: "Конкуренты", path: "/competitors", hash: "review" }],
  },
  {
    id: "explain-words",
    title: "Объяснение словами",
    wave: 2,
    status: "ready",
    note: "Фразы ядра для выбранного сценария. Вызова модели здесь нет.",
    links: [{ label: "Разбор", path: "/advisor", hash: "explain" }],
  },
  {
    id: "owner-facts",
    title: "Факты собственника",
    wave: 3,
    status: "ready",
    note: "Вставка выгрузки. Диапазон звонков от неё не меняется.",
    links: [{ label: "Трафик", path: "/analytics", hash: "export" }],
  },
  {
    id: "cabinet-read",
    title: "Чтение кабинетов",
    wave: 4,
    status: "ready",
    note: "Один коннектор — Яндекс Метрика, только чтение. Токен на экран не вводится.",
    links: [{ label: "Чтение", path: "/analytics", hash: "read" }],
  },
];

export function skillsByStatus(status: SkillStatus): readonly CatalogSkill[] {
  return SKILL_CATALOG.filter((skill) => skill.status === status);
}
