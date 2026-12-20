// Retrieval-Augmented Generation source.
//
// Wikipedia is used as the grounding corpus: it is free, needs no API key and
// is stable enough for factual quiz questions. Retrieval failures degrade
// gracefully (the pipeline simply runs ungrounded).

import { fetchWithTimeout } from "./keys";

export interface RagSource {
  title: string;
  url: string;
  snippet: string;
}

export interface RagResult {
  context: string;
  sources: RagSource[];
}

const WIKI_API = "https://en.wikipedia.org/w/api.php";
const MAX_CONTEXT_CHARS = 5000;
const RAG_TIMEOUT_MS = 12_000;

interface WikiSearchResponse {
  query?: { search?: { title?: string }[] };
}

interface WikiExtractResponse {
  query?: {
    pages?: Record<string, { title?: string; extract?: string }>;
  };
}

async function wiki(params: Record<string, string>): Promise<unknown | null> {
  const query = new URLSearchParams({ ...params, format: "json" });
  try {
    const res = await fetchWithTimeout(
      `${WIKI_API}?${query.toString()}`,
      {
        headers: {
          "User-Agent": "Questify/1.0 (educational quiz generator)",
          Accept: "application/json",
        },
      },
      RAG_TIMEOUT_MS
    );
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  }
}

export async function retrieveContext(topic: string): Promise<RagResult> {
  const query = topic.trim();
  if (!query) return { context: "", sources: [] };

  const search = (await wiki({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: "3",
  })) as WikiSearchResponse | null;

  const titles = (search?.query?.search ?? [])
    .map((item) => item.title)
    .filter((title): title is string => Boolean(title));

  if (titles.length === 0) return { context: "", sources: [] };

  const extracts = (await wiki({
    action: "query",
    prop: "extracts",
    explaintext: "1",
    exintro: "1",
    titles: titles.join("|"),
  })) as WikiExtractResponse | null;

  const pages = extracts?.query?.pages ?? {};
  const sources: RagSource[] = [];
  const parts: string[] = [];

  for (const title of titles) {
    const page = Object.values(pages).find((entry) => entry.title === title);
    const extract = typeof page?.extract === "string" ? page.extract.trim() : "";
    if (!extract) continue;

    sources.push({
      title,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(
        title.replace(/\s+/g, "_")
      )}`,
      snippet: extract.slice(0, 600),
    });
    parts.push(`${title}: ${extract}`);
  }

  return {
    context: parts.join("\n\n").slice(0, MAX_CONTEXT_CHARS),
    sources,
  };
}
