import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: list => {
        list.forEach(c => request.cookies.set(c.name, c.value));
        response = NextResponse.next({ request });
        list.forEach(c => response.cookies.set(c.name, c.value, c.options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser(); // also refreshes the session
  const path = request.nextUrl.pathname;
  const open = ["/login", "/forgot-password", "/auth/callback"].includes(path);
  const target = !user && !open ? "/login" : user && path === "/login" ? "/" : null;
  if (!target) return response;
  const redirect = NextResponse.redirect(new URL(target, request.url));
  response.cookies.getAll().forEach(c => redirect.cookies.set(c));
  return redirect;
}
export const config = { matcher: ["/((?!api/reminders/send|_next/|sw.js|manifest.webmanifest|.*\\.png|favicon.ico).*)"] };
