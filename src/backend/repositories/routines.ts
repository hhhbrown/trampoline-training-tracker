import type { SupabaseClient } from "@supabase/supabase-js";
import type { synchroPayload } from "@/domain/synchro/synchro-routines";

export function findRoutines(client: SupabaseClient, athleteId: number) {
    return client.from("routines").select("*").eq("athlete_id", athleteId).maybeSingle();
}

export function readDDLookup(client: SupabaseClient) {
    return client.from("dd_lookup").select("fig_code, difficulty");
}

export function findSynchroRoutine(client: SupabaseClient, athleteIds: number[]) {
    return client.from("synchro_routines")
        .select("id, athlete_id, routine_name, skills, difficulty, notes")
        .in("athlete_id", athleteIds).order("id").limit(1).maybeSingle();
}

export async function writeRoutines(client: SupabaseClient, athleteId: number, changes: Record<string, unknown>) {
    const { error } = await client.from("routines")
        .upsert({ ...changes, athlete_id: athleteId }, { onConflict: "athlete_id" });
    if (error) throw error;
}

export async function writeSynchroRoutine(client: SupabaseClient, id: number | null, changes: ReturnType<typeof synchroPayload>) {
    const table = client.from("synchro_routines");
    const query = id === null
        ? table.insert(changes)
        : table.update(changes).eq("id", id).eq("athlete_id", changes.athlete_id);
    const { data, error } = await query.select("id").single();
    if (error) throw error;
    return data.id as number;
}

export function findPrintableAthletes(client: SupabaseClient, coachId: number) {
    return client.from("athletes")
        .select("id, name, level, dmt_level")
        .eq("coach_id", coachId)
        .order("name");
}

export function listRoutineSources(client: SupabaseClient, athleteId: number) {
    return client.from("athletes").select("id, name, level").neq("id", athleteId).order("name");
}
