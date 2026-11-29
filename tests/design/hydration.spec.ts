import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/collections/all",
  "/products/black-tshirt-cowhide-corset-midi-dress",
  "/cart",
];

const VIEWPORTS = [
  ["desktop", { width: 1440, height: 1000 }],
  ["mobile", { width: 390, height: 844 }],
] as const;

test.describe("hydration", () => {
  for (const [name, viewport] of VIEWPORTS) {
    test(`key routes hydrate without mismatches at ${name}`, async ({ page }) => {
      const problems: string[] = [];

      page.on("console", (message) => {
        if (message.type() !== "error" && message.type() !== "warning") return;
        const text = message.text();
        if (/hydrat/i.test(text)) problems.push(text);
      });
      page.on("pageerror", (error) => {
        if (/hydrat/i.test(String(error))) problems.push(String(error));
      });

      await page.setViewportSize(viewport);

      for (const route of ROUTES) {
        await page.goto(route);
        await page.waitForLoadState("load");
        await page.waitForTimeout(700);
      }

      expect(problems).toEqual([]);
    });
  }
});
