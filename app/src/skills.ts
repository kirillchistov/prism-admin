export type SkillStatus = "ready" | "next" | "draft";

export type SkillsFrom = "razbor" | "corridor" | "shop" | "deal";

export interface SkillLink {
  label: string;
  path:
    | "/profile"
    | "/demo"
    | "/advisor"
    | "/report"
    | "/analytics"
    | "/competitors"
    | "/content"
    | "/start"
    | "/now"
    | "/moves"
    | "/plan"
    | "/week";
  hash?: "card" | "marking" | "review" | "explain" | "export" | "read" | "draft" | "post" | "place";
}

export interface CatalogSkill {
  id: string;
  title: string;
  wave: 0 | 1 | 2 | 3 | 4 | 5;
  status: SkillStatus;
  note: string;
  links: readonly SkillLink[];
  corridorLinks: readonly SkillLink[];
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
    corridorLinks: [
      { label: "Кто вы", path: "/start" },
      { label: "Что сейчас", path: "/now" },
    ],
  },
  {
    id: "evidence",
    title: "Метка у цифры",
    wave: 0,
    status: "ready",
    note: "Площадки выбранного сценария и метка у каждой цифры.",
    links: [{ label: "Разбор", path: "/advisor" }],
    corridorLinks: [{ label: "Ход", path: "/moves" }],
  },
  {
    id: "week-sheet",
    title: "Чеклист, чтение и текст подрядчику",
    wave: 0,
    status: "ready",
    note: "Запись недели, строка чтения и текст, который можно отдать.",
    links: [{ label: "Недельный отчёт", path: "/report" }],
    corridorLinks: [
      { label: "План", path: "/plan" },
      { label: "Неделя", path: "/week" },
    ],
  },
  {
    id: "channel-floors",
    title: "Пороги площадок",
    wave: 0,
    status: "ready",
    note: "Порог читаемого теста для категории брифа.",
    links: [{ label: "Трафик", path: "/analytics" }],
    corridorLinks: [{ label: "Ход", path: "/moves" }],
  },
  {
    id: "card-checklist",
    title: "Карточка Яндекс Бизнеса и 2ГИС",
    wave: 1,
    status: "ready",
    note: "Поля карточки и уже заведённые источники. Новой суммы здесь нет.",
    links: [{ label: "Конкуренты", path: "/competitors", hash: "card" }],
    corridorLinks: [{ label: "Что сейчас", path: "/now" }],
  },
  {
    id: "ads-marking",
    title: "Маркировка рекламы",
    wave: 1,
    status: "ready",
    note: "Напоминание. Текст объявления этот экран не готовит.",
    links: [{ label: "Контент", path: "/content", hash: "marking" }],
    corridorLinks: [{ label: "План", path: "/plan" }],
  },
  {
    id: "reviews",
    title: "Ответ на отзыв",
    wave: 1,
    status: "ready",
    note: "Пустое поле ответа. Целевой оценки нет.",
    links: [{ label: "Конкуренты", path: "/competitors", hash: "review" }],
    corridorLinks: [{ label: "План", path: "/plan" }],
  },
  {
    id: "explain-words",
    title: "Объяснение словами",
    wave: 2,
    status: "ready",
    note: "Откуда взялись цифры выбранного варианта. Модель здесь ничего не дописывает.",
    links: [{ label: "Разбор", path: "/advisor", hash: "explain" }],
    corridorLinks: [{ label: "Ход", path: "/moves" }],
  },
  {
    id: "owner-facts",
    title: "Факты собственника",
    wave: 3,
    status: "ready",
    note: "Файл выгрузки. Диапазон звонков от него не меняется.",
    links: [{ label: "Трафик", path: "/analytics", hash: "export" }],
    corridorLinks: [{ label: "Неделя", path: "/week", hash: "export" }],
  },
  {
    id: "cabinet-read",
    title: "Чтение кабинетов",
    wave: 4,
    status: "ready",
    note: "Яндекс Метрика, только чтение. Токен сюда вводить не нужно.",
    links: [{ label: "Чтение", path: "/analytics", hash: "read" }],
    corridorLinks: [{ label: "Неделя", path: "/week", hash: "export" }],
  },
  {
    id: "local-copy",
    title: "Текст для площадки",
    wave: 5,
    status: "draft",
    note: "Черновик из задачи выбранного сценария. Для клиники текст объявления не пишется.",
    links: [{ label: "Черновик", path: "/content", hash: "draft" }],
    corridorLinks: [{ label: "План", path: "/plan" }],
  },
  {
    id: "social-local",
    title: "Пост для точки",
    wave: 5,
    status: "draft",
    note: "Одно сообщение на неделю плана. Календаря на все площадки нет.",
    links: [{ label: "Пост", path: "/content", hash: "post" }],
    corridorLinks: [{ label: "План", path: "/plan" }],
  },
  {
    id: "card-profile",
    title: "Описание точки",
    wave: 5,
    status: "draft",
    note: "Только то, что уже есть в брифе. Адрес и услуги описание не дописывает.",
    links: [{ label: "Описание", path: "/content", hash: "place" }],
    corridorLinks: [{ label: "План", path: "/plan" }],
  },
];

export function skillsByStatus(status: SkillStatus): readonly CatalogSkill[] {
  return SKILL_CATALOG.filter((skill) => skill.status === status);
}

export function skillsFromSearch(search: string): SkillsFrom {
  const query = search.startsWith("?") ? search.slice(1) : search;
  const from = new URLSearchParams(query).get("from");
  if (from === "corridor" || from === "shop" || from === "deal") {
    return from;
  }
  return "razbor";
}

export function skillLinks(skill: CatalogSkill, from: SkillsFrom): readonly SkillLink[] {
  return from === "corridor" ? skill.corridorLinks : skill.links;
}
