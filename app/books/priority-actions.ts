"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type PriorityState = { error: string | null };

export async function changePriority(
  _previous: PriorityState,
  formData: FormData,
): Promise<PriorityState> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const bookId = formData.get("bookId");
  const priority = formData.get("priority");
  const view = formData.get("view") === "spine" ? "spine" : "cover";
  if (typeof bookId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookId)
    || (priority !== "now" && priority !== "later")) {
    return { error: "변경할 책을 다시 확인해 주세요." };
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

  const { error } = await supabase.rpc("set_book_priority", {
    p_book_id: bookId,
    p_new_priority: priority,
    p_visit_id: visitId,
  });
  if (error) {
    console.error("Priority change failed", { code: error.code, message: error.message });
    return { error: "우선순위를 바꾸지 못했어요. 책을 확인하고 다시 시도해 주세요." };
  }

  revalidatePath("/books");
  redirect(`/books?view=${view}&priority=changed`);
}
