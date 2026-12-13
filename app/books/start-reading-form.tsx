"use client";

import { useActionState } from "react";
import { startReadingBook, type StartReadingState } from "./start-reading-actions";

const initialState: StartReadingState = { error: null };

export function StartReadingForm({ bookId, view }: { bookId: string; view: "cover" | "spine" }) {
  const [state, formAction, pending] = useActionState(startReadingBook, initialState);

  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="view" value={view} />
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "옮기는 중…" : "읽는 중으로 옮기기"}
      </button>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
