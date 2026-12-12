import { ConfirmLogin } from "./confirm-login";
import { Suspense } from "react";

type CallbackPageProps = {
  searchParams: Promise<{ code?: string; sb_flow_id?: string; token_hash?: string; type?: string }>;
};

export default function AuthCallbackPage({ searchParams }: CallbackPageProps) {
  return <Suspense fallback={<main className="p-6">로그인 확인 중…</main>}><CallbackContent searchParams={searchParams} /></Suspense>;
}

async function CallbackContent({ searchParams }: CallbackPageProps) {
  const { code, sb_flow_id, token_hash, type } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6">
      <ConfirmLogin code={code} flowId={sb_flow_id} tokenHash={token_hash} type={type} />
    </main>
  );
}
