import { defineConfig } from "vite";

export default defineConfig({
  appType: "spa",
  base: process.env.PAGES_BASE ?? "/",
  server: { port: 5173 },
});
