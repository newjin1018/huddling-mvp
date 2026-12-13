"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getYes24Book, Yes24Error } from "@/lib/yes24";

export type SaveFinishedBookState = { error: string };

export async function saveFinishedBookDirectly(
  _previous: SaveFinishedBookState,
  formData: FormData,
): Promise<SaveFinishedBookState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const source = formData.get("source");
  const rawRating = formData.get("rating");
  if (typeof rawRating !== "string" || (rawRating !== "" && !/^[1-5]$/.test(rawRating))) {
    return { error: "별점은 1~5점 중에서 고르거나 비워 주세요." };
  }
  const rating = rawRating === "" ? null : Number(rawRating);

  let bookDetails: { source: "manual" | "yes24"; source_item_id: string | null; title: string | null; author: string | null; cover_kind: "example" | null; spine_kind: "example" | null };
  if (source === "yes24") {
    const itemId = formData.get("itemId");
    if (typeof itemId !== "string" || !/^\d{1,18}$/.test(itemId)) return { error: "책을 다시 골라 주세요." };
    try {
      if (!await getYes24Book(itemId)) return { error: "선택한 책을 확인하지 못했어요. 다시 검색해 주세요." };
    } catch (error) {
      return { error: error instanceof Yes24Error ? error.message : "책 확인에 실패했어요." };
    }
    bookDetails = { source: "yes24", source_item_id: itemId, title: null, author: null, cover_kind: null, spine_kind: null };
  } else if (source === "manual") {
    const rawTitle = formData.get("title");
    const rawAuthor = formData.get("author");
    const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
    const author = typeof rawAuthor === "string" ? rawAuthor.trim() : "";
    if (!title || title.length > 200) return { error: "책 제목을 200자 이내로 적어 주세요." };
    if (!author || author.length > 200) return { error: "저자를 200자 이내로 적어 주세요." };
    bookDetails = { source: "manual", source_item_id: null, title, author, cover_kind: "example", spine_kind: "example" };
  } else {
    return { error: "등록할 책을 다시 골라 주세요." };
  }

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
    ...bookDetails,
    owner_id: user.id,
    priority: null,
    status: "finished",
    origin: "direct",
    acquired_at: null,
    finished_at: new Date().toISOString(),
    rating,
    created_visit_id: visitId,
  });
  if (error) {
    if (error.code === "23505") return { error: "이미 목록에 담은 책이에요." };
    console.error("Direct finished book save failed", { code: error.code, message: error.message });
    return { error: "책을 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect("/books?directFinished=1");
}
