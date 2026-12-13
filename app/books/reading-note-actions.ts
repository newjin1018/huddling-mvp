"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ReadingNoteState = { error: string | null };

export async function saveReadingNote(
  _previous: ReadingNoteState,
  formData: FormData,
): Promise<ReadingNoteState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const bookId = formData.get("bookId");
  const rawNote = formData.get("readingNote");
  const view = formData.get("view") === "spine" ? "spine" : "cover";
  if (typeof bookId !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(bookId)) {
    return { error: "메모를 남길 책을 다시 확인해 주세요." };
  }
  if (typeof rawNote !== "string" || rawNote.trim().length > 200) {
    return { error: "메모는 200자 이내로 적어 주세요." };
  }

  const { data, error } = await supabase
    .from("book_entries")
    .update({ reading_note: rawNote.trim() || null })
    .eq("id", bookId)
    .eq("owner_id", user.id)
    .eq("status", "reading")
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("Reading note save failed", { code: error.code, message: error.message });
    return { error: "메모를 저장하지 못했어요. 읽는 중인 책인지 확인하고 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&note=saved`);
}
