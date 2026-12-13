"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StartReadingState = { error: string | null };

export async function startReadingBook(
  _previous: StartReadingState,
  formData: FormData,
): Promise<StartReadingState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const bookId = formData.get("bookId");
  const view = formData.get("view") === "spine" ? "spine" : "cover";
  if (typeof bookId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookId)) {
    return { error: "읽기 시작할 책을 다시 확인해 주세요." };
  }

  const { error } = await supabase.rpc("start_reading_book", { p_book_id: bookId });
  if (error) {
    console.error("Start reading failed", { code: error.code, message: error.message });
    return { error: "읽는 중으로 옮기지 못했어요. 책을 확인하고 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&reading=1`);
}
