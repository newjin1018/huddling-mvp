"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DiscoveryContextState = { error: string | null };

export async function saveDiscoveryContext(
  _previous: DiscoveryContextState,
  formData: FormData,
): Promise<DiscoveryContextState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const bookId = formData.get("bookId");
  const rawSource = formData.get("discoverySource");
  const rawLink = formData.get("sourceLink");
  const view = formData.get("view") === "spine" ? "spine" : "cover";

  if (typeof bookId !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(bookId)) {
    return { error: "책을 다시 확인해 주세요." };
  }
  if (typeof rawSource !== "string" || typeof rawLink !== "string") {
    return { error: "발견 경로와 링크를 다시 확인해 주세요." };
  }

  const discoverySource = rawSource.trim();
  const sourceLink = rawLink.trim();
  if (discoverySource.length > 100) {
    return { error: "발견 경로는 100자 이내로 적어 주세요." };
  }
  if (sourceLink.length > 500) {
    return { error: "링크는 500자 이내로 적어 주세요." };
  }
  if (sourceLink) {
    try {
      const url = new URL(sourceLink);
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname) {
        return { error: "링크는 http:// 또는 https:// 주소로 적어 주세요." };
      }
    } catch {
      return { error: "올바른 링크 주소를 적어 주세요." };
    }
  }

  const { data, error } = await supabase
    .from("book_entries")
    .update({ discovery_source: discoverySource || null, source_link: sourceLink || null })
    .eq("id", bookId)
    .eq("owner_id", user.id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("Discovery context save failed", { code: error.code, message: error.message });
    return { error: "발견 경로와 링크를 저장하지 못했어요. 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&context=saved`);
}
