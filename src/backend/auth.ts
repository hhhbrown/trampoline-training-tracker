import type { SupabaseClient } from "@supabase/supabase-js";

// The current club uses one Supabase Auth account for all coach groups.
export const coachEmail = process.env.COACH_EMAIL?.trim() || "shastatrampolinehb@gmail.com";

export async function hasCoachSession(client: SupabaseClient) {
    const { data: { user }, error } = await client.auth.getUser();
    return !error && user?.email?.toLowerCase() === coachEmail.toLowerCase();
}
