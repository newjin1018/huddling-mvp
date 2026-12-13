"use client";

import { useActionState } from "react";
import { saveManualBook, type SaveManualBookState } from "./manual-actions";

const initialState: SaveManualBookState = { error: "" };

export function SaveManualBookForm() {
  const [state, action, pending] = useActionState(saveManualBook, initialState);

  return (
    <form action={action} className="space-y-3">
      <p className="text-xs text-gray-600">직접 입력한 책의 표지와 책등은 실제 사진 대신 예시 이미지로 표시해요.</p>
      <label className="block text-sm">
        책 제목
        <input name="title" required maxLength={200} className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
      </label>
      <label className="block text-sm">
        저자
        <input name="author" required maxLength={200} className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" />
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">언제 읽고 싶나요?</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="priority" value="now" required />
          지금 당장 읽고 싶어요
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="priority" value="later" required />
          나중에 읽고 싶어요
        </label>
      </fieldset>
      <label className="block text-sm">
        끌렸던 이유 <span className="text-gray-500">(선택)</span>
        <input name="reason" maxLength={300} className="mt-1 block w-full rounded border border-gray-300 px-3 py-2" placeholder="한 줄만 남겨도 좋아요" />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
        {pending ? "저장 중…" : "직접 입력한 책 저장하기"}
      </button>
    </form>
  );
}
