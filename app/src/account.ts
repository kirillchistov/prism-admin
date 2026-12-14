import { createAuthClient } from "@neon/neon-js/auth";

export function authBaseUrl(): string {
  const value = import.meta.env.VITE_NEON_AUTH_URL;
  return typeof value === "string" ? value.trim() : "";
}

export function accountClient() {
  const url = authBaseUrl();
  if (!url) {
    return null;
  }
  return createAuthClient(url);
}
