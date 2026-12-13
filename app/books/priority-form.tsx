"use client";

import { useActionState } from "react";
import { changePriority, type PriorityState } from "./priority-actions";

const initialState: PriorityState = { error: null };

export function PriorityForm({ bookId, priority, view }: {
  bookId: string;
  priority: "now" | "later";
  view: "cover" | "spine";
}) {
  const [state, formAction, pending] = useActionState(changePriority, initialState);
  const nextPriority = priority === "now" ? "later" : "now";

  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="priority" value={nextPriority} />
      <input type="hidden" name="view" value={view} />
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "변경 중…" : priority === "now" ? "나중에 읽고 싶어요로 옮기기" : "지금 당장 읽고 싶어요로 옮기기"}
      </button>
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
