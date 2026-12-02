import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.CART_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } },
    },
  ],
  reporter: "list",
  testDir: "./tests/cart",
  timeout: 120_000,
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: process.env.CART_BASE_URL
    ? undefined
    : {
        command: "pnpm dev",
        env: {
          SHOPIFY_WEBHOOK_SECRET: "cart-e2e-secret",
        },
        reuseExistingServer: !process.env.CI,
        stderr: "ignore",
        stdout: "ignore",
        timeout: 120_000,
        url: baseURL,
      },
  workers: 1,
});
