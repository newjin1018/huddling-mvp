"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getYes24Book, Yes24Error } from "@/lib/yes24";

export type SaveBookState = { error: string };

export async function saveWantedBook(
  _previous: SaveBookState,
  formData: FormData,
): Promise<SaveBookState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const itemId = formData.get("itemId");
  const priority = formData.get("priority");
  const reason = formData.get("reason");
  if (typeof itemId !== "string" || !/^\d{1,18}$/.test(itemId)) {
    return { error: "책을 다시 골라 주세요." };
  }
  if (priority !== "now" && priority !== "later") {
    return { error: "지금 또는 나중 중 하나를 골라 주세요." };
  }
  if (typeof reason !== "string" || reason.trim().length > 300) {
    return { error: "관심 이유는 300자 이내로 적어 주세요." };
  }

  try {
    const book = await getYes24Book(itemId);
    if (!book) return { error: "선택한 책을 확인하지 못했어요. 다시 검색해 주세요." };
  } catch (error) {
    return { error: error instanceof Yes24Error ? error.message : "책 확인에 실패했어요." };
  }

  const cookieStore = await cookies();
  const existingVisitId = cookieStore.get("huddling_visit")?.value;
  const visitId = existingVisitId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existingVisitId)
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
    priority,
    status: "wanted",
    reason: reason.trim() || null,
    source: "yes24",
    source_item_id: itemId,
    origin: "wanted",
    created_visit_id: visitId,
  });
  if (error) {
    if (error.code === "23505") return { error: "이미 목록에 담은 책이에요." };
    console.error("Book save failed", { code: error.code, message: error.message });
    return { error: "책을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect("/books?added=1");
}
