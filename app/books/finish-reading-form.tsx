"use client";

import { useActionState } from "react";
import { finishReadingBook, type FinishReadingState } from "./finish-reading-actions";

const initialState: FinishReadingState = { error: null };

export function FinishReadingForm({ bookId, view }: { bookId: string; view: "cover" | "spine" }) {
  const [state, formAction, pending] = useActionState(finishReadingBook.bind(null, bookId), initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="view" value={view} />
      <label className="flex flex-col gap-1 text-sm" htmlFor={`rating-${bookId}`}>
        별점 (선택)
        <select id={`rating-${bookId}`} name="rating" defaultValue="" className="rounded border border-gray-400 bg-white px-2 py-1">
          <option value="">별점 없이 기록</option>
          {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}점</option>)}
        </select>
      </label>
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "옮기는 중…" : "다 읽음으로 옮기기"}
      </button>
      {state.error && <p role="alert" className="w-full text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
