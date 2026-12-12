import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const { code, flowId, tokenHash, type } = await request.json().catch(() => ({}));
  if ((!code || typeof code !== "string") && (!tokenHash || typeof tokenHash !== "string" || type !== "email")) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = typeof tokenHash === "string" && type === "email"
    ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" })
    : await supabase.auth.exchangeCodeForSession(
        code,
        typeof flowId === "string" && flowId ? { flowId } : undefined,
      );
  return NextResponse.json({ ok: !error }, { status: error ? 401 : 200 });
}
