import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getYes24Book } from "@/lib/yes24";

type Entry = {
  id: string;
  source_item_id: string | null;
  priority: "now" | "later";
  reason: string | null;
};

export default function BooksPage({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  return <Suspense fallback={<main className="p-6">내 책 목록을 여는 중…</main>}><BooksContent searchParams={searchParams} /></Suspense>;
}

async function BooksContent({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("book_entries")
    .select("id, source_item_id, priority, reason")
    .eq("owner_id", user.id)
    .eq("status", "wanted")
    .order("created_at", { ascending: false });

  const entries = (data ?? []) as Entry[];
  const books = await Promise.all(entries.map(async (entry) => {
    if (!entry.source_item_id) return { entry, book: null };
    try {
      return { entry, book: await getYes24Book(entry.source_item_id) };
    } catch {
      return { entry, book: null };
    }
  }));
  const { added } = await searchParams;

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl space-y-6 bg-white px-6 py-10 text-gray-900">
      <h1 className="text-2xl font-semibold">내 책 목록</h1>
      <p className="text-sm text-gray-600">{user.email}님, 반가워요.</p>
      <Link href="/books/new" className="inline-block rounded bg-black px-4 py-2 text-sm text-white">읽고 싶은 책 담기</Link>
      {added === "1" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">책을 목록에 담았어요.</p>}
      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">목록을 불러오지 못했어요. DB 설정을 확인하고 다시 시도해 주세요.</p>}
      {!error && books.length === 0 && <div className="rounded border border-gray-300 p-6 text-gray-700">아직 등록한 책이 없어요.</div>}
      {books.length > 0 && (
        <section aria-label="읽고 싶은 책" className="space-y-3">
          <h2 className="text-lg font-semibold">읽고 싶은 책</h2>
          {books.map(({ entry, book }) => (
            <article key={entry.id} className="flex gap-4 rounded border border-gray-300 p-4">
              {book?.coverUrl ? <Image src={book.coverUrl} alt={`${book.title} 표지`} width={80} height={112} unoptimized className="h-28 w-20 shrink-0 object-contain" /> : <div className="flex h-28 w-20 shrink-0 items-center justify-center bg-gray-100 text-center text-xs text-gray-600">{book ? "예시 이미지" : "표지 확인 중"}</div>}
              <div className="min-w-0">
                <h3 className="font-semibold">{book?.title ?? `책 정보 확인 중 · #${entry.source_item_id ?? "-"}`}</h3>
                {book && <p className="text-sm text-gray-600">{book.author}</p>}
                <p className="mt-2 text-sm font-medium">{entry.priority === "now" ? "지금 당장 읽고 싶어요" : "나중에 읽고 싶어요"}</p>
                {entry.reason && <p className="mt-1 text-sm">{entry.reason}</p>}
                {book?.productUrl && <a href={book.productUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm underline">예스24에서 보기</a>}
                {!book && <p className="mt-2 text-xs text-gray-500">예스24 정보를 가져오지 못했어요. 나중에 새로고침해 주세요.</p>}
              </div>
            </article>
          ))}
          <p className="text-xs text-gray-500">도서 정보 제공: 예스24 · 표지가 등록되지 않은 도서는 대체 이미지일 수 있어요.</p>
        </section>
      )}
    </main>
  );
}
