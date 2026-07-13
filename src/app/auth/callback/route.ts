import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeDestination(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/chat";
  try {
    const parsed = new URL(value, "https://gbs.invalid");
    return parsed.origin === "https://gbs.invalid" ? `${parsed.pathname}${parsed.search}${parsed.hash}` : "/chat";
  } catch {
    return "/chat";
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeDestination(url.searchParams.get("next")), url.origin));
  }
  return NextResponse.redirect(new URL("/auth/error", url.origin));
}

export const __test__ = { safeDestination };
