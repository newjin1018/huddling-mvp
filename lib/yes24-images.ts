import "server-only";
import { createHash } from "node:crypto";
import { cacheLife } from "next/cache";
import type { Yes24Book } from "./yes24";

type ImageInfo = { fingerprint: string; width: number; height: number };

// YES24 returns its generic "image preparing" JPEG with HTTP 200 for missing images.
const missingImageUrl = "https://image.yes24.com/goods/999999999999/L";

function jpegDimensions(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 8 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) return null;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return {
        height: (bytes[offset + 3] << 8) | bytes[offset + 4],
        width: (bytes[offset + 5] << 8) | bytes[offset + 6],
      };
    }
    offset += length;
  }
  return null;
}

async function getImageInfo(url: string): Promise<ImageInfo | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.hostname !== "image.yes24.com") return null;
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (new URL(response.url).hostname !== "image.yes24.com") return null;
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/jpeg")) return null;
    const length = Number(response.headers.get("content-length"));
    if (length > 1_000_000) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > 1_000_000) return null;
    const dimensions = jpegDimensions(bytes);
    if (!dimensions) return null;
    return {
      fingerprint: createHash("sha256").update(bytes).digest("hex"),
      ...dimensions,
    };
  } catch {
    return null;
  }
}

export async function getVerifiedYes24Images(book: Yes24Book): Promise<{
  coverUrl: string | null;
  spineUrl: string | null;
}> {
  const [missing, cover, spine] = await Promise.all([
    getImageInfo(missingImageUrl),
    book.coverUrl ? getImageInfo(book.coverUrl) : null,
    book.spineUrl ? getImageInfo(book.spineUrl) : null,
  ]);
  // If the generic image cannot be checked, keep the conservative example state.
  if (!missing) return { coverUrl: null, spineUrl: null };
  const actualCover = cover && cover.fingerprint !== missing.fingerprint;
  const actualSpine = spine && spine.fingerprint !== missing.fingerprint
    && spine.fingerprint !== cover?.fingerprint
    && spine.height >= 120 && spine.width * 10 <= spine.height * 4;
  return {
    coverUrl: actualCover ? book.coverUrl : null,
    spineUrl: actualSpine ? book.spineUrl : null,
  };
}
