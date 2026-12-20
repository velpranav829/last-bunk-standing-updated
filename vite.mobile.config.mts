import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const gameServerUrl = process.env.GAME_SERVER_URL?.trim().replace(/\/$/, "") ?? "";

export default defineConfig({
  root: resolve(projectRoot, "mobile"),
  plugins: [react()],
  publicDir: resolve(projectRoot, "public"),
  resolve: {
    alias: {
      "@": resolve(projectRoot, "src"),
    },
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env.NEXT_PUBLIC_GAME_SERVER_URL": JSON.stringify(gameServerUrl),
  },
  build: {
    outDir: resolve(projectRoot, "mobile-dist"),
    emptyOutDir: true,
    target: "es2022",
  },
});
