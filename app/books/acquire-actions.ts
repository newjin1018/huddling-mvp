"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AcquireState = { error: string | null };

export async function acquireBook(
  _previous: AcquireState,
  formData: FormData,
): Promise<AcquireState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const bookId = formData.get("bookId");
  const view = formData.get("view") === "spine" ? "spine" : "cover";
  if (typeof bookId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookId)) {
    return { error: "옮길 책을 다시 확인해 주세요." };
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

  const { error } = await supabase.rpc("acquire_wanted_book", {
    p_book_id: bookId,
    p_visit_id: visitId,
  });
  if (error) {
    console.error("Book acquisition failed", { code: error.code, message: error.message });
    return { error: "산 책 목록으로 옮기지 못했어요. 책을 확인하고 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&acquired=1`);
}
