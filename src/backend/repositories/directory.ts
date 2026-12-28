import type { SupabaseClient } from "@supabase/supabase-js";

export function listCoaches(client: SupabaseClient, order: "id" | "name") {
    return client.from("coaches").select("id, name").order(order);
}

export function coachName(client: SupabaseClient, coachId: number) {
    return client.from("coaches").select("name").eq("id", coachId).single();
}

export function groupAthletes(client: SupabaseClient, coachId: number) {
    return client.from("athletes")
        .select("id, name, level")
        .eq("coach_id", coachId)
        .order("name");
}
