"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SaveManualBookState = { error: string };

export async function saveManualBook(
  _previous: SaveManualBookState,
  formData: FormData,
): Promise<SaveManualBookState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const rawTitle = formData.get("title");
  const rawAuthor = formData.get("author");
  const priority = formData.get("priority");
  const rawReason = formData.get("reason");
  const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
  const author = typeof rawAuthor === "string" ? rawAuthor.trim() : "";
  const reason = typeof rawReason === "string" ? rawReason.trim() : "";

  if (!title || title.length > 200) return { error: "책 제목을 200자 이내로 적어 주세요." };
  if (!author || author.length > 200) return { error: "저자를 200자 이내로 적어 주세요." };
  if (priority !== "now" && priority !== "later") return { error: "지금 또는 나중 중 하나를 골라 주세요." };
  if (typeof rawReason !== "string" || reason.length > 300) return { error: "관심 이유는 300자 이내로 적어 주세요." };

  const cookieStore = await cookies();
  const existingVisitId = cookieStore.get("huddling_visit")?.value;
  const visitId = existingVisitId && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(existingVisitId)
    ? existingVisitId
    : randomUUID();
  if (visitId !== existingVisitId) {
    cookieStore.set("huddling_visit", visitId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }

  const { error } = await supabase.from("book_entries").insert({
    owner_id: user.id,
    title,
    author,
    priority,
    status: "wanted",
    reason: reason || null,
    source: "manual",
    source_item_id: null,
    origin: "wanted",
    cover_kind: "example",
    spine_kind: "example",
    created_visit_id: visitId,
  });
  if (error) {
    console.error("Manual book save failed", { code: error.code, message: error.message });
    return { error: "책을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect("/books?added=1");
}
