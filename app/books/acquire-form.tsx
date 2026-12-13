"use client";

import { useActionState } from "react";
import { acquireBook, type AcquireState } from "./acquire-actions";

const initialState: AcquireState = { error: null };

export function AcquireForm({ bookId, view }: { bookId: string; view: "cover" | "spine" }) {
  const [state, formAction, pending] = useActionState(acquireBook, initialState);

  return (
    <form action={formAction} className="mt-2">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="view" value={view} />
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "옮기는 중…" : "산 책으로 옮기기"}
      </button>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
