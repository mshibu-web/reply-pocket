import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/refresh-session";

const AUTH_PAGES = ["/login", "/signup"];

/**
 * ログイン状態を更新し、適切な画面へ案内する。
 * これは入口の案内にすぎず、各ページと各Server Actionでも必ず本人確認を行う。
 */
export async function proxy(request: NextRequest) {
  const { response, isSignedIn } = await refreshSession(request);

  // 保存などの送信（POST）は案内せず、Server Action の本人確認に任せる。
  if (request.method !== "GET") return response;

  if (AUTH_PAGES.includes(request.nextUrl.pathname) === isSignedIn) {
    const redirect = NextResponse.redirect(
      new URL(isSignedIn ? "/" : "/login", request.url),
    );
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  return response;
}

export const config = {
  // 画像などの静的なファイルを除く、すべての画面を対象にする。
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:ico|png|svg|webmanifest)$).*)",
  ],
};
