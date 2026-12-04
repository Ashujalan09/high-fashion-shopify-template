import { connection } from "next/server";

import { getTrendingSearchTerms } from "@/lib/search/trending/server";

export async function GET() {
  await connection();
  const terms = await getTrendingSearchTerms();
  return Response.json({ terms }, { headers: { "Cache-Control": "no-store" } });
}
