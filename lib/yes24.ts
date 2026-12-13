import "server-only";
import { cacheLife } from "next/cache";

export type Yes24Book = {
  itemId: string;
  title: string;
  author: string;
  coverUrl: string | null;
  spineUrl: string | null;
  productUrl: string | null;
};

type Yes24Response = {
  success?: boolean;
  errorCode?: string | null;
  data?: { items?: unknown[] };
};

export class Yes24Error extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Yes24Error";
  }
}

function safeUrl(value: unknown, hostname: string): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === hostname
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function parseBook(value: unknown): Yes24Book | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const itemId = String(item.itemId ?? "");
  const title = typeof item.title === "string" ? item.title.trim() : "";
  const author = typeof item.author === "string" ? item.author.trim() : "";
  if (!/^\d{1,18}$/.test(itemId) || !title || !author) return null;

  return {
    itemId,
    title,
    author,
    coverUrl: safeUrl(item.cover, "image.yes24.com"),
    spineUrl: safeUrl(item.sideCover, "image.yes24.com"),
    productUrl: safeUrl(item.link, "www.yes24.com"),
  };
}

async function requestYes24(path: string, params: URLSearchParams): Promise<Yes24Book[]> {
  const apiKey = process.env.YES24_API_KEY;
  if (!apiKey) throw new Yes24Error("예스24 검색 키가 아직 설정되지 않았어요.");

  let response: Response;
  try {
    response = await fetch(`https://apis.yes24.com/v1/goods/${path}?${params}`, {
      headers: { "X-Api-Key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new Yes24Error("책 정보를 가져오지 못했어요. 다시 시도해 주세요.");
  }

  let body: Yes24Response;
  try {
    body = (await response.json()) as Yes24Response;
  } catch {
    throw new Yes24Error("책 정보를 읽지 못했어요. 다시 시도해 주세요.");
  }
  if (response.status === 404 && body.errorCode === "SEARCH_001") return [];
  if (!response.ok || !body.success || !Array.isArray(body.data?.items)) {
    throw new Yes24Error("예스24 검색에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.");
  }
  return body.data.items.map(parseBook).filter((book): book is Yes24Book => book !== null);
}

export async function searchYes24Books(query: string): Promise<Yes24Book[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery || cleanQuery.length > 100) return [];
  return requestYes24("itemList", new URLSearchParams({
    query: cleanQuery,
    category: "BOOK",
    page: "1",
    pageSize: "10",
    detail: "N",
  }));
}

export async function getYes24Book(itemId: string): Promise<Yes24Book | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  if (!/^\d{1,18}$/.test(itemId)) return null;
  const items = await requestYes24("itemDetail", new URLSearchParams({
    searchType: "ItemId",
    query: itemId,
    detail: "N",
  }));
  return items.find((item) => item.itemId === itemId) ?? null;
}
