import { TRENDING_SEARCH_TERMS } from "@/lib/search";

const TRENDING_LIMIT = TRENDING_SEARCH_TERMS.length;
const TRENDING_MAX = 100;
const WEEK_TTL_SECONDS = 60 * 60 * 24 * 30;

interface RedisConfig {
  token: string;
  url: string;
}

interface RedisResponse {
  error?: string;
  result?: unknown;
}

function redisConfig(): RedisConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { token, url };
}

function normalizeTerm(term: string): string | null {
  const normalized = term.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 100);
  return normalized.length >= 2 ? normalized : null;
}

// ISO week keeps the ranking window recent while still surviving a quiet day.
function weekKey(weeksAgo = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - weeksAgo * 7);
  const thursday = new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + 4 - (date.getUTCDay() || 7),
    ),
  );
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `search:trending:${thursday.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

async function pipeline(commands: unknown[][]): Promise<RedisResponse[] | null> {
  const config = redisConfig();
  if (!config) return null;
  try {
    const response = await fetch(`${config.url}/pipeline`, {
      body: JSON.stringify(commands),
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    return Array.isArray(payload) ? (payload as RedisResponse[]) : null;
  } catch {
    return null;
  }
}

export async function recordSearchTerm(term: string): Promise<void> {
  const normalized = normalizeTerm(term);
  if (!normalized) return;
  const key = weekKey();
  await pipeline([
    ["ZINCRBY", key, "1", normalized],
    ["EXPIRE", key, String(WEEK_TTL_SECONDS)],
    ["ZREMRANGEBYRANK", key, "0", String(-TRENDING_MAX - 1)],
  ]);
}

export async function getTrendingSearchTerms(limit = TRENDING_LIMIT): Promise<string[]> {
  const responses = await pipeline([
    ["ZREVRANGE", weekKey(), "0", String(limit - 1)],
    ["ZREVRANGE", weekKey(1), "0", String(limit - 1)],
  ]);
  const terms: string[] = [];
  for (const response of responses ?? []) {
    if (!Array.isArray(response.result)) continue;
    for (const term of response.result) {
      if (typeof term === "string" && term && !terms.includes(term)) terms.push(term);
    }
  }
  for (const fallback of TRENDING_SEARCH_TERMS) {
    if (terms.length >= limit) break;
    if (!terms.includes(fallback)) terms.push(fallback);
  }
  return terms.slice(0, limit);
}
