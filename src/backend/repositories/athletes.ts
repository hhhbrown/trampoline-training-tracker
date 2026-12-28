import type { SupabaseClient } from "@supabase/supabase-js";
import type { eventPayload } from "@/domain/athlete-events";

type AthleteRow = ReturnType<typeof eventPayload> & {
    name: string;
    level: string;
    coach_id: number;
    date_of_birth: string | null;
    gender: string | null;
};

export function externalPartnerColumn(client: SupabaseClient) {
    return client.from("athletes").select("external_synchro_partner_id").limit(0);
}

export function athleteOptions(client: SupabaseClient) {
    return Promise.all([
        client.from("competition_levels").select("name").eq("discipline", "TRI").order("min_age").order("name"),
        client.from("athletes").select("id, name").order("name"),
        externalPartnerColumn(client),
        client.from("external_athletes").select("id, name, club").order("name"),
    ]);
}

export function athleteProfile(client: SupabaseClient, athleteId: number, coachId?: number) {
    const query = client.from("athletes").select("*").eq("id", athleteId);
    if (coachId !== undefined) query.eq("coach_id", coachId);
    return query.single();
}

export function saveAthlete(client: SupabaseClient, values: AthleteRow, athleteId?: number) {
    const athletes = client.from("athletes");
    const query = athleteId === undefined ? athletes.insert(values) : athletes.update(values).eq("id", athleteId);
    return query.select("id").single();
}

export function deleteAthlete(client: SupabaseClient, athleteId: number) {
    return client.from("athletes").delete().eq("id", athleteId).select("id").single();
}
