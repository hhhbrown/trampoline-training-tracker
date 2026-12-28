import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { hasCoachSession } from "@/backend/auth";

export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request });
    const client = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll(updates) {
                    // Make refreshed cookies visible to both this render and the next request.
                    for (const { name, value } of updates) request.cookies.set(name, value);
                    response = NextResponse.next({ request });
                    for (const { name, value, options } of updates) response.cookies.set(name, value, options);
                },
            },
        }
    );

    if (await hasCoachSession(client)) return response;
    return NextResponse.redirect(new URL("/coach-login", request.url));
}

export const config = { matcher: ["/coach/:path*"] };
