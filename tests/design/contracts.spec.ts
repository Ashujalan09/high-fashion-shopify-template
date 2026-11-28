import { expect, test } from "@playwright/test";

test.describe("storefront contracts", () => {
  test("homepage type and product card hierarchy", async ({ page }) => {
    await page.goto("/");
    const styles = await page.evaluate(() => {
      const read = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const style = getComputedStyle(element);
        return {
          lineHeight: style.lineHeight,
          size: style.fontSize,
          weight: style.fontWeight,
        };
      };
      return {
        h2: read("main h2"),
      };
    });
    expect(styles.h2).toEqual({ lineHeight: "23px", size: "18px", weight: "400" });
  });

  test("collection grid, typography and mobile containment", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/collections/all");
    await page.waitForFunction(() => {
      const card = document.querySelector('[data-slot="product-card"]');
      const grid = card?.parentElement;
      return grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length === 4 : false;
    });
    const desktop = await page.evaluate(() => {
      const card = document.querySelector('[data-slot="product-card"]');
      const grid = card?.parentElement;
      const heading = document.querySelector("main h1");
      const style = heading ? getComputedStyle(heading) : null;
      const gridStyle = grid ? getComputedStyle(grid) : null;
      const title = card?.querySelector("h3");
      const titleStyle = title ? getComputedStyle(title) : null;
      const price = card?.querySelector(".tabular-nums");
      const priceStyle = price ? getComputedStyle(price) : null;
      const media = card?.querySelector('a[aria-hidden="true"]');
      const mediaRect = media?.getBoundingClientRect();
      return {
        columns: gridStyle?.gridTemplateColumns.split(" ").length,
        columnGap: gridStyle?.columnGap,
        heading: style
          ? { lineHeight: style.lineHeight, size: style.fontSize, weight: style.fontWeight }
          : null,
        mediaRatio: mediaRect ? mediaRect.height / mediaRect.width : null,
        price: priceStyle
          ? {
              color: priceStyle.color,
              lineHeight: priceStyle.lineHeight,
              size: priceStyle.fontSize,
              weight: priceStyle.fontWeight,
            }
          : null,
        rowGap: gridStyle?.rowGap,
        title: titleStyle
          ? {
              lineHeight: titleStyle.lineHeight,
              size: titleStyle.fontSize,
              weight: titleStyle.fontWeight,
            }
          : null,
      };
    });
    expect(desktop.columns).toBe(4);
    expect(desktop.columnGap).toBe("0px");
    expect(desktop.rowGap).toBe("120px");
    expect(desktop.heading).toEqual({ lineHeight: "23px", size: "18px", weight: "400" });
    expect(desktop.title).toEqual({ lineHeight: "18px", size: "14px", weight: "400" });
    expect(desktop.price).toEqual({
      color: "rgb(53, 53, 53)",
      lineHeight: "16px",
      size: "12px",
      weight: "400",
    });
    expect(desktop.mediaRatio).toBeCloseTo(1.25, 2);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/collections/all");
    await page.waitForFunction(() => {
      const card = document.querySelector('[data-slot="product-card"]');
      const grid = card?.parentElement;
      return grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length === 2 : false;
    });
    const mobile = await page.evaluate(() => {
      const card = document.querySelector('[data-slot="product-card"]');
      const grid = card?.parentElement;
      const gridStyle = grid ? getComputedStyle(grid) : null;
      const filter = document.querySelector('[data-slot="filter-trigger"]');
      const filterRect = filter?.getBoundingClientRect();
      return {
        columns: gridStyle?.gridTemplateColumns.split(" ").length,
        filterHeight: filterRect?.height,
        innerWidth: window.innerWidth,
        rowGap: gridStyle?.rowGap,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(mobile.columns).toBe(2);
    expect(mobile.rowGap).toBe("24px");
    expect(mobile.filterHeight).toBeGreaterThanOrEqual(36);
    expect(mobile.scrollWidth).toBeLessThanOrEqual(mobile.innerWidth);
  });

  test("product detail disclosures, typography and gallery targets", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/products/black-tshirt-cowhide-corset-midi-dress");
    await page.locator("main h1").waitFor();
    await page.locator("[data-slot=accordion] summary").first().waitFor();
    const pdp = await page.evaluate(() => {
      const read = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const style = getComputedStyle(element);
        return {
          lineHeight: style.lineHeight,
          size: style.fontSize,
          weight: style.fontWeight,
        };
      };
      return {
        addToCartHeight: document
          .querySelector('main form button[type="submit"]')
          ?.getBoundingClientRect().height,
        disclosure: read("[data-slot=accordion] summary"),
        disclosureCount: document.querySelectorAll("[data-slot=accordion] details").length,
        h1: read("main h1"),
        summaryHeight: document
          .querySelector("[data-slot=accordion] summary")
          ?.getBoundingClientRect().height,
        tabRoles: document.querySelectorAll('[role="tab"], [role="tabpanel"]').length,
      };
    });
    expect(pdp.h1).toEqual({ lineHeight: "16px", size: "12px", weight: "600" });
    expect(pdp.disclosure).toEqual({ lineHeight: "16px", size: "12px", weight: "400" });
    expect(pdp.disclosureCount).toBe(3);
    expect(pdp.tabRoles).toBe(0);
    expect(pdp.summaryHeight).toBeGreaterThanOrEqual(36);
    expect(pdp.addToCartHeight).toBeGreaterThanOrEqual(36);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/products/black-tshirt-cowhide-corset-midi-dress");
    await page
      .locator('[data-slot="product-gallery"] [role="region"]')
      .waitFor({ state: "visible" });
    const gallery = await page.evaluate(() => {
      const region = document.querySelector('[data-slot="product-gallery"] [role="region"]');
      if (!region) return null;
      return {
        clientWidth: region.clientWidth,
        pageWidth: document.documentElement.scrollWidth,
        scrollWidth: region.scrollWidth,
        viewportWidth: window.innerWidth,
      };
    });
    expect(gallery).not.toBeNull();
    expect(gallery!.scrollWidth).toBeGreaterThan(gallery!.clientWidth);
    expect(gallery!.pageWidth).toBeLessThanOrEqual(gallery!.viewportWidth);
  });

  test("visible interactive targets meet the 36px contract", async ({ page }) => {
    const paths = [
      "/",
      "/blogs/journal-2",
      "/collections/all",
      "/pages/size-guide",
      "/products/black-tshirt-cowhide-corset-midi-dress",
      "/search?q=corset",
    ];
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      for (const path of paths) {
        await page.goto(path);
        const small = await page.evaluate(() => {
          const roots = ["[data-app-header]", "main", "footer"]
            .map((selector) => document.querySelector(selector))
            .filter(Boolean) as Element[];
          const elements = roots.flatMap((root) => [
            ...root.querySelectorAll(
              'a, button, input, select, textarea, [role="button"], [role="tab"]',
            ),
          ]);
          return elements
            .filter((element) => {
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              if (rect.width === 0 || rect.height === 0) return false;
              if (
                style.visibility === "hidden" ||
                style.display === "none" ||
                style.opacity === "0"
              ) {
                return false;
              }
              if (element.closest(".sr-only")) return false;
              if (element.closest("p")) return false;
              if (element.matches("input[type=hidden]")) return false;
              if (rect.width <= 1 && rect.height <= 1) return false;
              return true;
            })
            .filter((element) => {
              const rect = element.getBoundingClientRect();
              const tag = element.tagName.toLowerCase();
              const minimum = tag === "input" || tag === "select" || tag === "textarea" ? 35 : 36;
              const minimumWidth =
                tag === "input" && (element as HTMLInputElement).type === "number" ? 20 : minimum;
              return rect.height < minimum || rect.width < minimumWidth;
            })
            .map((element) => {
              const rect = element.getBoundingClientRect();
              return {
                label:
                  element.getAttribute("aria-label") ||
                  element.textContent?.trim().slice(0, 40) ||
                  element.tagName,
                height: Math.round(rect.height),
                tag: element.tagName,
                width: Math.round(rect.width),
              };
            });
        });
        expect(small, `undersized targets on ${path} at ${width}px`).toEqual([]);
      }
    }
  });
});
