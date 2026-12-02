export const APP_ROUTES = [
  { path: "/dashboard", id: "dashboard", label: "Дашборд", group: "Аналитика" },
  { path: "/sales", id: "sales", label: "Продажи", group: "Аналитика" },
  { path: "/leads", id: "leads", label: "Лиды", group: "Аналитика" },
  { path: "/analytics", id: "traffic", label: "Трафик", group: "Аналитика" },
  { path: "/report", id: "report", label: "Недельный отчёт", group: "Аналитика" },
  { path: "/advisor", id: "advisor", label: "Разбор", group: "Инструменты" },
  { path: "/demo", id: "demo", label: "Бриф", group: "Инструменты" },
  { path: "/competitors", id: "competitors", label: "Конкуренты", group: "Инструменты" },
  { path: "/content", id: "content", label: "Контент", group: "Инструменты" },
  { path: "/profile", id: "profile", label: "Профиль", group: "Настройки" },
] as const;

export type AppRoute = (typeof APP_ROUTES)[number];
export type PageId = AppRoute["id"] | "landing";

export function pageFromPath(pathname: string): PageId {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return APP_ROUTES.find((route) => route.path === path)?.id ?? "landing";
}
