import type { SupabaseClient } from "@supabase/supabase-js";
import { competesInEvent, eventPayload, type AthleteEvents } from "@/domain/athlete-events";

export async function prepareEventPayload(events: AthleteEvents, client: SupabaseClient, externalPartnerAvailable: boolean) {
    let resolved = events;
    if (competesInEvent(events.synLevel) && events.partnerType === "external") {
        if (!externalPartnerAvailable) throw new Error("External partner access is unavailable. Reload and check database permissions.");
        if (events.externalPartnerId === "new") {
            const { data, error } = await client.from("external_athletes")
                .insert({ name: events.externalName.trim(), club: events.externalClub.trim() || null })
                .select("id").single();
            if (error) throw new Error(error.message);
            resolved = { ...events, externalPartnerId: String(data.id) };
        }
    }
    return { events: resolved, payload: eventPayload(resolved, externalPartnerAvailable) };
}

