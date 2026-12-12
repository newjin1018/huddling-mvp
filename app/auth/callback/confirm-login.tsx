"use client";

import { useEffect, useState } from "react";

export function ConfirmLogin({ code, flowId, tokenHash, type }: { code?: string; flowId?: string; tokenHash?: string; type?: string }) {
  const hasCredential = Boolean(code || (tokenHash && type === "email"));
  const [failed, setFailed] = useState(!hasCredential);

  useEffect(() => {
    if (!hasCredential) return;
    let active = true;
    fetch("/auth/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, flowId, tokenHash, type }),
    })
      .then((response) => {
        if (!response.ok) throw new Error("Authentication failed");
        window.location.replace("/books");
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, [code, flowId, tokenHash, type, hasCredential]);

  return failed ? (
    <>
      <h1 className="text-2xl font-semibold">로그인 링크를 확인하지 못했어요</h1>
      <p role="alert">링크가 만료됐거나 이미 사용됐을 수 있어요. 새 링크를 받아 주세요.</p>
      <a href="/login" className="underline">로그인 화면으로 돌아가기</a>
    </>
  ) : (
    <>
      <h1 className="text-2xl font-semibold">로그인 확인 중</h1>
      <p role="status">잠시만 기다려 주세요.</p>
    </>
  );
}
