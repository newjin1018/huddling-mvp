"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function sendLoginLink(formData: FormData) {
  const email = formData.get("email");
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    redirect("/login?error=email");
  }

  const origin = (await headers()).get("origin");
  if (!origin) {
    redirect("/login?error=request");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: new URL("/auth/callback", origin).toString(),
    },
  });

  if (error) {
    console.error("Supabase login link request failed", {
      code: error.code,
      status: error.status,
      message: error.message,
    });
    const knownErrorCodes = new Set([
      "email_address_not_authorized",
      "over_email_send_rate_limit",
      "over_request_rate_limit",
      "otp_disabled",
    ]);
    const errorCode = error.code && knownErrorCodes.has(error.code) ? error.code : "send";
    redirect(`/login?error=${errorCode}`);
  }
  redirect("/login?sent=1");
}
