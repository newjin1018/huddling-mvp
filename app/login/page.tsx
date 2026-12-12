import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { sendLoginLink } from "./actions";

type LoginPageProps = {
  searchParams: Promise<{ sent?: string; error?: string }>;
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  return <Suspense fallback={<main className="p-6">로그인 화면을 여는 중…</main>}><LoginContent searchParams={searchParams} /></Suspense>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/books");

  const { sent, error } = await searchParams;
  const errorMessage = error === "email"
    ? "올바른 이메일 주소를 입력해 주세요."
    : error === "request"
      ? "요청을 확인할 수 없어요. 다시 시도해 주세요."
      : error === "email_address_not_authorized"
        ? "Supabase 기본 메일 서비스에서는 프로젝트 팀원의 이메일에만 보낼 수 있어요. 인증 메일 설정을 확인해 주세요."
        : error === "over_email_send_rate_limit"
          ? "인증 메일 발송 한도에 도달했어요. 잠시 기다린 뒤 다시 시도해 주세요."
          : error === "over_request_rate_limit"
            ? "요청이 너무 잦아요. 잠시 기다린 뒤 다시 시도해 주세요."
            : error === "otp_disabled"
              ? "이메일 링크 로그인이 꺼져 있어요. Supabase 이메일 인증 설정을 확인해 주세요."
      : error === "send"
        ? "로그인 링크를 보내지 못했어요. 잠시 뒤 다시 시도해 주세요."
        : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-6 bg-white px-6 py-12 text-gray-900">
      <h1 className="text-2xl font-semibold">내 책 목록에 들어가기</h1>
      {sent === "1" ? (
        <div role="status" className="rounded border border-green-300 bg-green-50 p-4 text-green-900">
          이메일로 로그인 링크를 보냈어요. 메일함에서 링크를 눌러 주세요.
        </div>
      ) : (
        <p className="text-sm text-gray-600">이메일 링크로 로그인하면 내 책 목록을 볼 수 있어요.</p>
      )}
      {errorMessage && <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{errorMessage}</p>}
      <form action={sendLoginLink} className="flex flex-col gap-3">
        <label htmlFor="email" className="font-medium">이메일</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="rounded border border-gray-400 bg-white px-3 py-2 text-gray-900 placeholder:text-gray-500" placeholder="name@example.com" />
        <button type="submit" className="rounded bg-black px-4 py-2 font-medium text-white">로그인 링크 받기</button>
      </form>
    </main>
  );
}
