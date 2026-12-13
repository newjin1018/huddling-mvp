"use client";

import { useActionState } from "react";
import { saveFinishedRating, type FinishedRatingState } from "./finished-rating-actions";

const initialState: FinishedRatingState = { error: null };

export function FinishedRatingForm({ bookId, rating, view }: { bookId: string; rating: number | null; view: "cover" | "spine" }) {
  const [state, formAction, pending] = useActionState(saveFinishedRating, initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="view" value={view} />
      <label className="flex flex-col gap-1 text-sm" htmlFor={`finished-rating-${bookId}`}>
        별점 (선택)
        <select id={`finished-rating-${bookId}`} name="rating" defaultValue={rating === null ? "" : String(rating)} className="rounded border border-gray-400 bg-white px-2 py-1">
          <option value="">별점 없음</option>
          {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}점</option>)}
        </select>
      </label>
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "저장 중…" : "별점 저장"}
      </button>
      {state.error && <p role="alert" className="w-full text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
