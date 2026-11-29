import { type Page, expect, test } from "@playwright/test";

const NAV_BOUNDARY = '<template id="B:0"></template>';
const NAV_CHUNK_OPEN = '<div hidden id="S:0">';
const NAV_SWAP = '$RC("B:0","S:0")';

/**
 * Freeze the streamed document after the nav resolves but before the cart boundary does.
 *
 * On a slow first load the shell paints the nav fallbacks, then the nav chunk lands, then the cart
 * chunk lands. This rewrites the response so the resolved nav is in place and every Suspense fallback
 * stays visible, which is exactly the window where a mismatched cart fallback flashes.
 */
function freezeAfterNavSwap(html: string): string {
  const boundary = html.indexOf(NAV_BOUNDARY);
  if (boundary === -1) {
    throw new Error("Expected the nav Suspense boundary B:0 in the streamed document.");
  }

  const fallbackEnd = html.indexOf("</header>", boundary);
  if (fallbackEnd === -1) {
    throw new Error("Expected the header fallback after the nav boundary.");
  }

  const chunkStart = html.indexOf(NAV_CHUNK_OPEN);
  const chunkScript = html.indexOf(NAV_SWAP);
  if (chunkStart === -1 || chunkScript === -1) {
    throw new Error("Expected the resolved nav chunk S:0 in the streamed document.");
  }

  const chunkEnd = html.lastIndexOf("</div>", chunkScript);
  if (chunkEnd < chunkStart) {
    throw new Error("Could not find the end of the resolved nav chunk.");
  }

  const navMarkup = html.slice(chunkStart + NAV_CHUNK_OPEN.length, chunkEnd);
  const frozen = html.slice(0, boundary) + navMarkup + html.slice(fallbackEnd + "</header>".length);

  // Without scripts the remaining Suspense boundaries stay on their fallbacks.
  return frozen.replace(/<script[\s\S]*?<\/script>/gi, "");
}

async function freezeCartFallback(page: Page) {
  await page.route("**/*", async (route) => {
    const request = route.request();
    const isDocument = request.resourceType() === "document";
    const isHome = new URL(request.url()).pathname === "/";
    if (!isDocument || !isHome) {
      await route.continue();
      return;
    }

    const response = await route.fetch();
    await route.fulfill({
      body: freezeAfterNavSwap(await response.text()),
      contentType: "text/html; charset=utf-8",
      status: 200,
    });
  });

  await page.goto("/");
  await page.waitForTimeout(300);
}

interface CartFallbackState {
  rect: { height: number; width: number } | null;
  visibleIcons: number;
  visibleTexts: number;
}

function readCartFallback(): CartFallbackState {
  // `sr-only` keeps a 1×1 box, so a real visible control must be larger than that.
  const visible = (element: Element) => {
    const rect = element.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1 && getComputedStyle(element).visibility !== "hidden";
  };
  const texts = [...document.querySelectorAll("header span")].filter(
    (span) => span.textContent?.trim() === "Bag" && visible(span),
  );
  const icons = [...document.querySelectorAll("header svg.lucide-shopping-bag")].filter(visible);
  const rect = texts[0]?.getBoundingClientRect();

  return {
    rect: rect ? { height: rect.height, width: rect.width } : null,
    visibleIcons: icons.length,
    visibleTexts: texts.length,
  };
}

test.describe("streamed navbar fallbacks", () => {
  test("desktop bag fallback is the resolved text chip, not an icon", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await freezeCartFallback(page);

    const state = await page.evaluate(readCartFallback);
    expect(state.visibleTexts).toBe(1);
    expect(state.visibleIcons).toBe(0);
    expect(state.rect?.width).toBe(36);
    expect(state.rect?.height).toBe(36);
  });

  test("mobile bag fallback stays an icon", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freezeCartFallback(page);

    const state = await page.evaluate(readCartFallback);
    expect(state.visibleTexts).toBe(0);
    expect(state.visibleIcons).toBe(1);
  });
});
