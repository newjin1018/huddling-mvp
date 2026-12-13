import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { searchYes24Books, Yes24Error } from "@/lib/yes24";
import { SaveBookForm } from "./save-form";
import { SaveManualBookForm } from "./save-manual-form";
import { SaveFinishedBookForm } from "./save-finished-form";

type SearchParams = Promise<{ q?: string | string[]; mode?: string | string[] }>;

export default function NewBookPage({ searchParams }: { searchParams: SearchParams }) {
  return <Suspense fallback={<main className="p-6">책 검색을 여는 중…</main>}><NewBookContent searchParams={searchParams} /></Suspense>;
}

async function NewBookContent({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const finishedMode = params.mode === "finished";
  let books: Awaited<ReturnType<typeof searchYes24Books>> = [];
  let error = "";
  if (query) {
    if (query.length > 100) {
      error = "검색어는 100자 이내로 입력해 주세요.";
    } else {
      try {
        books = await searchYes24Books(query);
      } catch (caught) {
        error = caught instanceof Yes24Error ? caught.message : "검색에 실패했어요. 다시 시도해 주세요.";
      }
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl space-y-6 bg-white px-6 py-10 text-gray-900">
      <Link href="/books" className="text-sm underline">← 내 책 목록</Link>
      <h1 className="text-2xl font-semibold">책 등록하기</h1>
      <nav aria-label="등록할 책의 상태" className="flex gap-3 text-sm">
        <Link href="/books/new" aria-current={!finishedMode ? "page" : undefined} className={!finishedMode ? "font-semibold underline" : "underline"}>읽고 싶은 책</Link>
        <Link href="/books/new?mode=finished" aria-current={finishedMode ? "page" : undefined} className={finishedMode ? "font-semibold underline" : "underline"}>이미 가진 책 / 다 읽은 책</Link>
      </nav>
      {finishedMode && <p className="text-sm text-gray-600">예전에 다 읽은 책을 바로 ‘다 읽음’ 목록에 등록해요. 별점은 선택이에요.</p>}
      <form action="/books/new" method="get" className="flex gap-2">
        {finishedMode && <input type="hidden" name="mode" value="finished" />}
        <input name="q" type="search" defaultValue={query} required maxLength={100} placeholder="책 제목 또는 저자" className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2" />
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">검색</button>
      </form>
      {!query && <p className="text-sm text-gray-600">기억나는 제목이나 저자 이름으로 찾아보세요.</p>}
      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error} 검색 버튼을 눌러 다시 시도할 수 있어요.</p>}
      {query && !error && books.length === 0 && (
        <section className="space-y-3 rounded border border-gray-300 p-4" aria-label="직접 입력">
          <p className="text-sm">검색 결과가 없어요. 제목과 저자를 직접 적어 등록할 수 있어요.</p>
          {finishedMode ? <SaveFinishedBookForm manual /> : <SaveManualBookForm />}
        </section>
      )}
      {books.length > 0 && (
        <section aria-label="검색 결과" className="space-y-4">
          <p className="text-sm text-gray-600">검색 결과 {books.length}권 · 도서 정보 제공: 예스24</p>
          {books.map((book) => (
            <article key={book.itemId} className="rounded border border-gray-300 p-4">
              <div className="flex gap-4">
                {book.coverUrl ? <Image src={book.coverUrl} alt={`${book.title} 표지`} width={80} height={112} unoptimized className="h-28 w-20 shrink-0 object-contain" /> : <div className="flex h-28 w-20 shrink-0 items-center justify-center bg-gray-100 text-center text-xs">예시 이미지</div>}
                <div className="min-w-0">
                  <h2 className="font-semibold">{book.title}</h2>
                  <p className="mt-1 text-sm text-gray-600">{book.author}</p>
                  {book.productUrl && <a href={book.productUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm underline">예스24에서 보기</a>}
                  {book.coverUrl && <p className="mt-2 text-xs text-gray-500">예스24 표지 이미지 · 미등록 도서는 대체 이미지일 수 있어요.</p>}
                </div>
              </div>
              {finishedMode ? <SaveFinishedBookForm itemId={book.itemId} /> : <SaveBookForm itemId={book.itemId} />}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
