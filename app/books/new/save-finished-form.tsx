"use client";

import { useActionState } from "react";
import { saveFinishedBookDirectly, type SaveFinishedBookState } from "./finished-actions";

const initialState: SaveFinishedBookState = { error: "" };

export function SaveFinishedBookForm({ itemId, manual = false }: { itemId?: string; manual?: boolean }) {
  const [state, action, pending] = useActionState(saveFinishedBookDirectly, initialState);

  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="source" value={manual ? "manual" : "yes24"} />
      {manual ? (
        <>
          <p className="text-xs text-gray-600">직접 입력한 책의 표지와 책등은 예시 이미지로 표시해요.</p>
          <label className="block text-sm">책 제목
            <input name="title" required maxLength={200} className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
          </label>
          <label className="block text-sm">저자
            <input name="author" required maxLength={200} className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
          </label>
        </>
      ) : <input type="hidden" name="itemId" value={itemId} />}
      <label className="block text-sm">별점 <span className="text-gray-500">(선택)</span>
        <select name="rating" defaultValue="" className="mt-1 block rounded border border-gray-300 px-3 py-2">
          <option value="">별점 없이 기록</option>
          {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating}점</option>)}
        </select>
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
        {pending ? "저장 중…" : "다 읽은 책으로 등록하기"}
      </button>
    </form>
  );
}
