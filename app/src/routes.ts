export const APP_ROUTES = [
  { path: "/dashboard", id: "dashboard", label: "Дашборд", group: "Аналитика" },
  { path: "/sales", id: "sales", label: "Продажи", group: "Аналитика" },
  { path: "/leads", id: "leads", label: "Лиды", group: "Аналитика" },
  { path: "/analytics", id: "traffic", label: "Трафик", group: "Аналитика" },
  { path: "/report", id: "report", label: "Недельный отчёт", group: "Аналитика" },
  { path: "/advisor", id: "advisor", label: "Разбор", group: "Инструменты" },
  { path: "/clients", id: "clients", label: "Клиенты", group: "Инструменты" },
  { path: "/demo", id: "demo", label: "Бриф", group: "Инструменты" },
  { path: "/skills", id: "skills", label: "Навыки", group: "Инструменты" },
  { path: "/competitors", id: "competitors", label: "Конкуренты", group: "Инструменты" },
  { path: "/content", id: "content", label: "Контент", group: "Инструменты" },
  { path: "/profile", id: "profile", label: "Профиль", group: "Настройки" },
] as const;

export const CORRIDOR_ROUTES = [
  { path: "/start", id: "start", label: "Кто вы" },
  { path: "/now", id: "now", label: "Что сейчас" },
  { path: "/moves", id: "moves", label: "Ход" },
  { path: "/plan", id: "plan", label: "План" },
  { path: "/week", id: "week", label: "Неделя" },
] as const;

export const SHOP_ROUTES = [
  { path: "/shop/start", id: "shop-start", label: "Кто вы" },
  { path: "/shop/now", id: "shop-now", label: "Что сейчас" },
  { path: "/shop/moves", id: "shop-moves", label: "Ход" },
  { path: "/shop/plan", id: "shop-plan", label: "План" },
  { path: "/shop/week", id: "shop-week", label: "Неделя" },
] as const;

export const DEAL_ROUTES = [
  { path: "/deal/start", id: "deal-start", label: "Кто вы" },
  { path: "/deal/now", id: "deal-now", label: "Что сейчас" },
  { path: "/deal/moves", id: "deal-moves", label: "Ход" },
  { path: "/deal/plan", id: "deal-plan", label: "План" },
  { path: "/deal/week", id: "deal-week", label: "Неделя" },
] as const;

export type AppRoute = (typeof APP_ROUTES)[number];
export type CorridorRoute = (typeof CORRIDOR_ROUTES)[number];
export type ShopRoute = (typeof SHOP_ROUTES)[number];
export type DealRoute = (typeof DEAL_ROUTES)[number];
export type PageId = AppRoute["id"] | CorridorRoute["id"] | ShopRoute["id"] | DealRoute["id"] | "landing";

export function isCorridorPage(page: PageId): page is CorridorRoute["id"] {
  return CORRIDOR_ROUTES.some((route) => route.id === page);
}

export function isShopPage(page: PageId): page is ShopRoute["id"] {
  return SHOP_ROUTES.some((route) => route.id === page);
}

export function isDealPage(page: PageId): page is DealRoute["id"] {
  return DEAL_ROUTES.some((route) => route.id === page);
}

export function isOwnerPage(page: PageId): boolean {
  return isCorridorPage(page) || isShopPage(page) || isDealPage(page);
}

export function readBase(): string {
  let value = "/";
  try {
    value = import.meta.env.BASE_URL || "/";
  } catch {
    value = "/";
  }
  return value.endsWith("/") ? value : `${value}/`;
}

export function appHref(path: string, base = readBase()): string {
  const normalized = base.endsWith("/") ? base : `${base}/`;
  if (path === "/" || path === "") {
    return normalized;
  }
  return `${normalized}${path.replace(/^\//, "")}`;
}

export function pageFromPath(pathname: string, base = readBase()): PageId {
  const prefix = (base.endsWith("/") ? base.slice(0, -1) : base);
  let path = pathname;
  if (prefix !== "" && (path === prefix || path.startsWith(`${prefix}/`))) {
    path = path.slice(prefix.length) || "/";
  }
  if (path.length > 1 && path.endsWith("/")) {
    path = path.slice(0, -1);
  }
  if (path === "") {
    path = "/";
  }
  return (
    APP_ROUTES.find((route) => route.path === path)?.id ??
    CORRIDOR_ROUTES.find((route) => route.path === path)?.id ??
    SHOP_ROUTES.find((route) => route.path === path)?.id ??
    DEAL_ROUTES.find((route) => route.path === path)?.id ??
    "landing"
  );
}
