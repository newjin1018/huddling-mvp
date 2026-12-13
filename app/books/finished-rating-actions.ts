"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FinishedRatingState = { error: string | null };

export async function saveFinishedRating(
  _previous: FinishedRatingState,
  formData: FormData,
): Promise<FinishedRatingState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const bookId = formData.get("bookId");
  const rawRating = formData.get("rating");
  const view = formData.get("view") === "spine" ? "spine" : "cover";
  if (typeof bookId !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(bookId)) {
    return { error: "다 읽은 책을 다시 확인해 주세요." };
  }
  if (typeof rawRating !== "string" || (rawRating !== "" && !/^[1-5]$/.test(rawRating))) {
    return { error: "별점은 1~5점 중에서 고르거나 비워 주세요." };
  }

  const rating = rawRating === "" ? null : Number(rawRating);
  const { error } = await supabase.rpc("set_finished_rating", { p_book_id: bookId, p_rating: rating });
  if (error) {
    console.error("Finished rating save failed", { code: error.code, message: error.message });
    return { error: "별점을 저장하지 못했어요. 다 읽은 책인지 확인하고 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&rating=saved`);
}
