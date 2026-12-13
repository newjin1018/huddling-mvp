"use client";

import { useActionState } from "react";
import { saveReadingNote, type ReadingNoteState } from "./reading-note-actions";

const initialState: ReadingNoteState = { error: null };

export function ReadingNoteForm({ bookId, note, view }: { bookId: string; note: string | null; view: "cover" | "spine" }) {
  const [state, formAction, pending] = useActionState(saveReadingNote, initialState);

  return (
    <form action={formAction} className="mt-3 space-y-2">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="view" value={view} />
      <label className="block text-sm">짧은 메모 <span className="text-gray-500">(선택)</span>
        <input name="readingNote" type="text" maxLength={200} defaultValue={note ?? ""} placeholder="다음에 펼칠 때 기억할 한 줄" className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
      </label>
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "저장 중…" : "메모 저장"}
      </button>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
