import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.FRONTEND_PORT ?? "3000"),
    origin:
      process.env.FRONTEND_ORIGIN ??
      `http://localhost:${process.env.FRONTEND_PORT ?? "3000"}`,
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
    globals: true,
    exclude: ["**/node_modules/**", "**/dist/**", "**/tests/**"],
  },
});
