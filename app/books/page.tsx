import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

export default function BooksPage() {
  return <Suspense fallback={<main className="p-6">내 책 목록을 여는 중…</main>}><BooksContent /></Suspense>;
}

async function BooksContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-semibold">내 책 목록</h1>
      <p className="text-sm text-gray-600">{user.email}님, 반가워요.</p>
      <div className="rounded border border-gray-300 p-6 text-gray-700">
        아직 등록한 책이 없어요.
      </div>
    </main>
  );
}
