"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FinishReadingState = { error: string | null };

export async function finishReadingBook(
  bookId: string,
  _previous: FinishReadingState,
  formData: FormData,
): Promise<FinishReadingState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const view = formData.get("view") === "spine" ? "spine" : "cover";
  const rawRating = formData.get("rating");
  if (typeof bookId !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(bookId)) {
    return { error: "다 읽은 책을 다시 확인해 주세요." };
  }
  if (typeof rawRating !== "string" || (rawRating !== "" && !/^[1-5]$/.test(rawRating))) {
    return { error: "별점은 비워 두거나 1~5점 중에서 골라 주세요." };
  }

  const rating = rawRating === "" ? null : Number(rawRating);
  const { error } = await supabase.rpc("finish_reading_book", { p_book_id: bookId, p_rating: rating });
  if (error) {
    console.error("Finish reading failed", { code: error.code, message: error.message });
    return { error: "다 읽음으로 옮기지 못했어요. 책을 확인하고 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&finished=1`);
}
