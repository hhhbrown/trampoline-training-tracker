import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server Components read the session. Route Handlers also persist refreshed tokens.
export async function createClient(mode: "read" | "write" = "read") {
    const store = await cookies();
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: () => store.getAll(),
                setAll(updates) {
                    if (mode === "read") return;
                    for (const { name, value, options } of updates) store.set(name, value, options);
                },
            },
        }
    );
}
