"use client";

import { useActionState } from "react";
import { saveDiscoveryContext, type DiscoveryContextState } from "./discovery-context-actions";

const initialState: DiscoveryContextState = { error: null };

export function DiscoveryContextForm({ bookId, discoverySource, sourceLink, view }: {
  bookId: string;
  discoverySource: string | null;
  sourceLink: string | null;
  view: "cover" | "spine";
}) {
  const [state, formAction, pending] = useActionState(saveDiscoveryContext, initialState);

  return (
    <form action={formAction} className="mt-3 space-y-2 rounded border border-gray-200 p-3">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="view" value={view} />
      <label className="block text-sm">발견 경로 <span className="text-gray-500">(선택)</span>
        <input name="discoverySource" type="text" maxLength={100} defaultValue={discoverySource ?? ""} placeholder="예: 인스타그램 추천" className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
      </label>
      <label className="block text-sm">링크 <span className="text-gray-500">(선택)</span>
        <input name="sourceLink" type="url" maxLength={500} defaultValue={sourceLink ?? ""} placeholder="https://..." className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
      </label>
      <button type="submit" disabled={pending} className="rounded border border-gray-400 px-3 py-1 text-sm disabled:opacity-50">
        {pending ? "저장 중…" : "발견 정보 저장"}
      </button>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
