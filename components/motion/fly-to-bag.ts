const THUMB_WIDTH = 56;
const THUMB_END_SCALE = 0.3;

function isShown(element: Element) {
  return element.getClientRects().length > 0;
}

// The CSS minifier rewrites `650ms` as `.65s`.
function toMilliseconds(value: string) {
  const amount = Number.parseFloat(value);
  return value.endsWith("ms") ? amount : amount * 1000;
}

function rootToken(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

// Resolves at once under reduced motion or when either end is missing, so callers can always await it.
export function flyToBag(origin: Element | null | undefined, imageUrl: string | undefined) {
  const bag = [...document.querySelectorAll('[data-slot="bag-link"]')].find(isShown);
  if (
    !origin ||
    !bag ||
    !imageUrl ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    typeof Element.prototype.animate !== "function"
  ) {
    return Promise.resolve();
  }

  const from = origin.getBoundingClientRect();
  const to = bag.getBoundingClientRect();
  // A translated-off-screen header still reports client rects, so the thumbnail must land somewhere visible.
  if (to.bottom <= 0 || to.top >= window.innerHeight) return Promise.resolve();
  const width = THUMB_WIDTH;
  const height = width * 1.5;
  const startX = from.left + from.width / 2 - width / 2;
  const startY = from.top + from.height / 2 - height / 2;
  const dx = to.left + to.width / 2 - (startX + width / 2);
  const dy = to.top + to.height / 2 - (startY + height / 2);
  const duration = toMilliseconds(rootToken("--motion-fly", "650ms"));
  const easeStandard = rootToken("--ease-standard", "ease-out");

  // Separate horizontal and vertical easings bend the straight path into an arc.
  const track = document.createElement("div");
  const thumb = document.createElement("div");
  track.setAttribute("aria-hidden", "true");
  Object.assign(track.style, {
    height: `${height}px`,
    left: `${startX}px`,
    pointerEvents: "none",
    position: "fixed",
    top: `${startY}px`,
    width: `${width}px`,
    zIndex: rootToken("--z-toast", "70"),
  });
  Object.assign(thumb.style, {
    backgroundColor: "var(--surface)",
    backgroundImage: `url(${JSON.stringify(imageUrl)})`,
    backgroundPosition: "center",
    backgroundSize: "cover",
    height: "100%",
    width: "100%",
  });
  track.append(thumb);
  document.body.append(track);

  const horizontal = track.animate([{ translate: "0 0" }, { translate: `${dx}px 0` }], {
    duration,
    easing: easeStandard,
    fill: "forwards",
  });
  const vertical = thumb.animate(
    [
      { opacity: 1, scale: "1", translate: "0 0" },
      { opacity: 1, offset: 0.7, scale: "0.6" },
      { opacity: 0.4, scale: String(THUMB_END_SCALE), translate: `0 ${dy}px` },
    ],
    { duration, easing: "cubic-bezier(0.55, 0, 0.9, 0.45)", fill: "forwards" },
  );

  return Promise.all([horizontal.finished, vertical.finished])
    .catch(() => undefined)
    .then(() => {
      track.remove();
      bag.animate([{ scale: "1" }, { scale: "1.2" }, { scale: "1" }], {
        duration: duration / 2,
        easing: easeStandard,
      });
    });
}
