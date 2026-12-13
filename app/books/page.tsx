import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getYes24Book, type Yes24Book } from "@/lib/yes24";
import { getVerifiedYes24Images } from "@/lib/yes24-images";
import { PriorityForm } from "./priority-form";
import { AcquireForm } from "./acquire-form";
import { StartReadingForm } from "./start-reading-form";
import { FinishReadingForm } from "./finish-reading-form";
import { ReadingNoteForm } from "./reading-note-form";
import { FinishedRatingForm } from "./finished-rating-form";
import { DiscoveryContextForm } from "./discovery-context-form";

type Entry = {
  id: string;
  source_item_id: string | null;
  title: string | null;
  author: string | null;
  priority: "now" | "later";
  status: "wanted" | "acquired" | "reading" | "finished";
  rating: number | null;
  reason: string | null;
  discovery_source: string | null;
  source_link: string | null;
  reading_note: string | null;
  cover_kind: "example" | null;
  spine_kind: "example" | null;
};
type ListedBook = {
  entry: Entry;
  book: Yes24Book | null;
  images: { coverUrl: string | null; spineUrl: string | null };
};
type BookView = "cover" | "spine";
type SearchParams = Promise<{ acquired?: string; added?: string; priority?: string; reading?: string; finished?: string; directFinished?: string; note?: string; rating?: string; context?: string; view?: string }>;

export default function BooksPage({ searchParams }: { searchParams: SearchParams }) {
  return <Suspense fallback={<main className="p-6">내 책 목록을 여는 중…</main>}><BooksContent searchParams={searchParams} /></Suspense>;
}

function BookCard({ item, view }: { item: ListedBook; view: BookView }) {
  const { entry, book, images } = item;
  const title = book?.title ?? entry.title ?? `책 정보 확인 중 · #${entry.source_item_id ?? "-"}`;
  const author = book?.author ?? entry.author;
  const isManualExample = view === "cover" ? entry.cover_kind === "example" : entry.spine_kind === "example";
  const imageUrl = isManualExample ? null : view === "cover" ? images.coverUrl : images.spineUrl;

  return (
    <article className="flex gap-4 rounded border border-gray-300 p-4">
      <div className="flex h-32 w-20 shrink-0 items-center justify-center bg-gray-100">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={`${title} ${view === "cover" ? "표지" : "책등"}`}
            width={view === "cover" ? 80 : 32}
            height={128}
            unoptimized
            className="max-h-32 max-w-20 object-contain"
          />
        ) : (
          <div className={view === "cover" ? "flex h-28 w-16 items-center justify-center border bg-white text-center text-xs text-gray-600" : "flex h-28 w-8 items-center justify-center border bg-white text-center text-xs text-gray-600"}>
            예시
          </div>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="font-semibold">{title}</h3>
        {author && <p className="mt-1 text-sm text-gray-600">{author}</p>}
        {entry.status === "wanted" && <p className="mt-2 text-sm">{entry.priority === "now" ? "지금 당장 읽고 싶어요" : "나중에 읽고 싶어요"}</p>}
        {entry.reason && <p className="mt-1 text-sm">{entry.reason}</p>}
        <p className="mt-2 text-sm">발견 경로: {entry.discovery_source ?? "없음"}</p>
        {entry.source_link ? <a href={entry.source_link} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block break-all text-sm underline">저장한 링크 보기</a> : <p className="mt-1 text-sm text-gray-500">링크 없음</p>}
        <DiscoveryContextForm bookId={entry.id} discoverySource={entry.discovery_source} sourceLink={entry.source_link} view={view} />
        {book?.productUrl && <a href={book.productUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm underline">예스24에서 보기</a>}
        {!book && entry.source_item_id && <p className="mt-2 text-xs text-gray-500">예스24 정보를 가져오지 못했어요. 나중에 새로고침해 주세요.</p>}
        {!imageUrl && <p className="mt-2 text-xs text-gray-500">{view === "cover" ? "표지" : "책등"} 예시 이미지</p>}
        {entry.status === "wanted" && <>
          <PriorityForm bookId={entry.id} priority={entry.priority} view={view} />
          <AcquireForm bookId={entry.id} view={view} />
        </>}
        {entry.status === "acquired" && <StartReadingForm bookId={entry.id} view={view} />}
        {entry.status === "reading" && <>
          <ReadingNoteForm bookId={entry.id} note={entry.reading_note} view={view} />
          <FinishReadingForm bookId={entry.id} view={view} />
        </>}
        {entry.status === "finished" && <>
          <p className="mt-2 text-sm">{entry.rating === null ? "별점 없음" : `별점 ${entry.rating}점`}</p>
          <FinishedRatingForm bookId={entry.id} rating={entry.rating} view={view} />
        </>}
      </div>
    </article>
  );
}

function BookGroup({ title, items, view }: { title: string; items: ListedBook[]; view: BookView }) {
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-lg font-semibold">{title} · {items.length}권</h2>
      {items.length === 0 ? <p className="rounded border border-gray-300 p-4 text-sm text-gray-600">아직 이 목록에 담은 책이 없어요.</p> : items.map((item) => <BookCard key={item.entry.id} item={item} view={view} />)}
    </section>
  );
}

async function BooksContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("book_entries")
    .select("id, source_item_id, title, author, priority, status, reason, discovery_source, source_link, reading_note, rating, cover_kind, spine_kind")
    .eq("owner_id", user.id)
    .in("status", ["wanted", "acquired", "reading", "finished"])
    .order("created_at", { ascending: false });

  const entries = (data ?? []) as Entry[];
  const books = await Promise.all(entries.map(async (entry): Promise<ListedBook> => {
    if (!entry.source_item_id) return { entry, book: null, images: { coverUrl: null, spineUrl: null } };
    try {
      const book = await getYes24Book(entry.source_item_id);
      return {
        entry,
        book,
        images: book ? await getVerifiedYes24Images(book) : { coverUrl: null, spineUrl: null },
      };
    } catch {
      return { entry, book: null, images: { coverUrl: null, spineUrl: null } };
    }
  }));
  const { acquired, added, priority, reading, finished, directFinished, note, rating, context, view: viewParam } = await searchParams;
  const view: BookView = viewParam === "spine" ? "spine" : "cover";

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl space-y-6 bg-white px-6 py-10 text-gray-900">
      <h1 className="text-2xl font-semibold">내 책 목록</h1>
      <p className="text-sm text-gray-600">{user.email}님, 반가워요.</p>
      <Link href="/books/new" className="inline-block rounded bg-black px-4 py-2 text-sm text-white">읽고 싶은 책 담기</Link>
      {added === "1" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">책을 목록에 담았어요.</p>}
      {priority === "changed" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">책의 우선순위를 바꿨어요.</p>}
      {acquired === "1" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">산 책 목록으로 옮겼어요.</p>}
      {reading === "1" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">읽는 중 목록으로 옮겼어요.</p>}
      {finished === "1" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">다 읽음 목록으로 옮겼어요.</p>}
      {directFinished === "1" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">예전에 다 읽은 책을 등록했어요.</p>}
      {note === "saved" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">읽는 중 메모를 저장했어요.</p>}
      {rating === "saved" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">별점을 저장했어요.</p>}
      {context === "saved" && <p role="status" className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">발견 정보와 링크를 저장했어요.</p>}
      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">목록을 불러오지 못했어요. DB 설정을 확인하고 다시 시도해 주세요.</p>}
      {!error && books.length === 0 && <div className="rounded border border-gray-300 p-6 text-gray-700">아직 등록한 책이 없어요.</div>}
      {!error && books.length > 0 && (
        <>
          <div className="flex gap-2" aria-label="책 이미지 보기 방식">
            <form action="/books" method="get"><button name="view" value="cover" type="submit" aria-pressed={view === "cover"} className={view === "cover" ? "rounded bg-black px-3 py-2 text-sm text-white" : "rounded border px-3 py-2 text-sm"}>표지 보기</button></form>
            <form action="/books" method="get"><button name="view" value="spine" type="submit" aria-pressed={view === "spine"} className={view === "spine" ? "rounded bg-black px-3 py-2 text-sm text-white" : "rounded border px-3 py-2 text-sm"}>책등 보기</button></form>
          </div>
          <BookGroup title="지금 당장 읽고 싶어요" items={books.filter(({ entry }) => entry.status === "wanted" && entry.priority === "now")} view={view} />
          <BookGroup title="나중에 읽고 싶어요" items={books.filter(({ entry }) => entry.status === "wanted" && entry.priority === "later")} view={view} />
          <BookGroup title="산 책" items={books.filter(({ entry }) => entry.status === "acquired")} view={view} />
          <BookGroup title="읽는 중" items={books.filter(({ entry }) => entry.status === "reading")} view={view} />
          <BookGroup title="다 읽음" items={books.filter(({ entry }) => entry.status === "finished")} view={view} />
          <p className="text-xs text-gray-500">도서 정보 제공: 예스24 · 실제 사진을 확인할 수 없으면 예시 이미지로 표시해요.</p>
        </>
      )}
    </main>
  );
}
