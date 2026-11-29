export type Tone = "dark" | "light";

export interface EdgeTones {
  left: Tone;
  right: Tone;
}

const PAPER_LUMINANCE = 1;
const DARK_BACKDROP_MAX_LUMINANCE = 0.45;
const SAMPLE_WIDTH = 64;
const ARROW_EDGE_INSET = 8;
const ARROW_SIZE = 44;
const CACHE_LIMIT = 200;

const cache = new Map<string, EdgeTones | null>();
const measured = new WeakMap<HTMLImageElement, { inset: number; src: string; tones: EdgeTones }>();
let surface: HTMLCanvasElement | undefined;

function channelLuminance(value: number) {
  const channel = value / 255;
  return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

// The box is the layout box; a CSS `scale` then grows the photograph about its centre and the media clips it.
function renderedContent(
  image: HTMLImageElement,
  box: { height: number; width: number },
  style: CSSStyleDeclaration,
): { height: number; width: number; x: number; y: number } | null {
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  if (!naturalWidth || !naturalHeight || !box.width || !box.height) return null;

  const fit = style.objectFit === "cover" ? Math.max : Math.min;
  const ratio = fit(box.width / naturalWidth, box.height / naturalHeight);
  const scale = style.scale === "none" ? [1, 1] : style.scale.split(" ").map(Number);
  const width = naturalWidth * ratio * (scale[0] || 1);
  const height = naturalHeight * ratio * (scale[1] || scale[0] || 1);
  return { height, width, x: (box.width - width) / 2, y: (box.height - height) / 2 };
}

function averageLuminance(
  pixels: Uint8ClampedArray,
  columns: { end: number; start: number },
  rows: { end: number; start: number },
  width: number,
) {
  let covered = 0;
  let luminous = 0;
  let total = 0;
  for (let y = rows.start; y < rows.end; y += 1) {
    for (let x = columns.start; x < columns.end; x += 1) {
      const offset = (y * width + x) * 4;
      const alpha = pixels[offset + 3] / 255;
      total += 1;
      if (alpha === 0) continue;
      covered += alpha;
      luminous +=
        alpha *
        (0.2126 * channelLuminance(pixels[offset]) +
          0.7152 * channelLuminance(pixels[offset + 1]) +
          0.0722 * channelLuminance(pixels[offset + 2]));
    }
  }
  if (total === 0) return PAPER_LUMINANCE;
  // Transparent pixels show the paper surface behind the image, so they count as a light backdrop.
  return (luminous + PAPER_LUMINANCE * (total - covered)) / total;
}

/**
 * Reads the backdrop behind the gallery arrows so the chevron stays legible when the photo changes.
 * Returns null until the image is decoded; callers retry on the element's load event.
 */
export function readEdgeTones(
  image: HTMLImageElement,
  options: { bottomInset?: number } = {},
): EdgeTones | null {
  if (!image.complete || image.naturalWidth === 0) return null;

  const inset = options.bottomInset ?? 0;
  const previous = measured.get(image);
  if (previous && previous.src === image.currentSrc && previous.inset === inset) {
    return previous.tones;
  }

  // `clientWidth`/`clientHeight` are the untransformed layout axes, so a `scale` is applied exactly once.
  const box = { height: image.clientHeight, width: image.clientWidth };
  if (!box.width || !box.height) return null;
  const style = getComputedStyle(image);
  const key = [image.currentSrc, box.width, box.height, style.objectFit, style.scale, inset].join(
    "|",
  );
  const cached = cache.get(key);
  if (cached !== undefined) {
    if (cached) measured.set(image, { inset, src: image.currentSrc, tones: cached });
    return cached;
  }

  const content = renderedContent(image, box, style);
  if (!content) return null;

  const ratio = SAMPLE_WIDTH / box.width;
  const width = SAMPLE_WIDTH;
  const height = Math.max(1, Math.round(box.height * ratio));
  surface ??= document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const context = surface.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  let tones: EdgeTones | null = null;
  try {
    context.clearRect(0, 0, width, height);
    context.drawImage(
      image,
      content.x * ratio,
      content.y * ratio,
      content.width * ratio,
      content.height * ratio,
    );
    const { data } = context.getImageData(0, 0, width, height);
    const middle = (box.height - inset) / 2;
    const rows = {
      start: Math.max(0, Math.round((middle - ARROW_SIZE / 2) * ratio)),
      end: Math.min(height, Math.round((middle + ARROW_SIZE / 2) * ratio)),
    };
    const left = {
      start: Math.round(ARROW_EDGE_INSET * ratio),
      end: Math.round((ARROW_EDGE_INSET + ARROW_SIZE) * ratio),
    };
    const right = {
      start: Math.max(0, Math.round((box.width - ARROW_EDGE_INSET - ARROW_SIZE) * ratio)),
      end: Math.round((box.width - ARROW_EDGE_INSET) * ratio),
    };
    const toTone = (luminance: number): Tone =>
      luminance < DARK_BACKDROP_MAX_LUMINANCE ? "dark" : "light";
    tones = {
      left: toTone(averageLuminance(data, left, rows, width)),
      right: toTone(averageLuminance(data, right, rows, width)),
    };
  } catch {
    // A tainted canvas or a browser without 2D context keeps the ink default.
    tones = null;
  }

  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, tones);
  if (tones) measured.set(image, { inset, src: image.currentSrc, tones });
  return tones;
}
