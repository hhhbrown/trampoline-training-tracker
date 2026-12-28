import type { SupabaseClient } from "@supabase/supabase-js";
import { trampolineOptionalColumns } from "@/domain/trampoline/trampoline-optionals";

export function findProgressAthlete(client: SupabaseClient, athleteId: number, coachId?: number) {
    const query = client.from("athletes")
        .select("id, name, level, date_of_birth, coach_id")
        .eq("id", athleteId);
    if (coachId !== undefined) query.eq("coach_id", coachId);
    return query.single();
}

export function listRoutineProgress(client: SupabaseClient, athleteId: number, includeCounts: boolean) {
    const table = client.from("routine_progress");
    const query = includeCounts
        ? table.select("id, recorded_at, routine_type, difficulty, completed_count, plan_item_counts")
        : table.select("id, recorded_at, routine_type, difficulty, completed_count");
    return query.eq("athlete_id", athleteId).order("recorded_at", { ascending: false });
}

export function listBounceRecords(client: SupabaseClient, athleteId: number) {
    return client.from("ten_bounce_records")
        .select("id, recorded_at, difficulty, notes")
        .eq("athlete_id", athleteId)
        .order("recorded_at", { ascending: true });
}

export function recentSeniorBounces(client: SupabaseClient, athleteId: number) {
    return client.from("ten_bounce_records")
        .select("id, recorded_at, difficulty, highest_indv_bounce")
        .eq("athlete_id", athleteId)
        .order("recorded_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(10);
}

export function findOptionalRoutines(client: SupabaseClient, athleteId: number) {
    return client.from("routines")
        .select(trampolineOptionalColumns)
        .eq("athlete_id", athleteId)
        .maybeSingle();
}
