import { defineConfig } from "@playwright/test";

// The dev server started by Playwright uses .env.test (a TEST database), never your real data.
try {
  process.loadEnvFile(".env.test");
} catch {
  // .env.test missing: tests that need the database will fail with a clear error
}

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3000" },
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: false,
    timeout: 120_000,
    env: process.env as Record<string, string>,
  },
});
