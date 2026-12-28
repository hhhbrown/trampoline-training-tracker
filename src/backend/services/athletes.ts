import { listCoaches } from "../repositories/directory";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ServiceError } from "../errors";
import * as athletes from "@/backend/repositories/athletes";
import { prepareEventPayload } from "@/backend/repositories/athlete-events";
import { resolveSynchroPartner } from "@/backend/repositories/synchro-partner";
import type { EditAthleteInput } from "@/backend/validators/athletes";
import { eventValidation } from "@/domain/athlete-events";
import { createClient } from "@/backend/supabase";
import { createStarterPlan } from "./plans";

export async function getAthleteOptions(client?: SupabaseClient) {
    const [levels, partners, column, external] = await athletes.athleteOptions(client ?? await createClient());
    const triLevels = (levels.data ?? []).map(level => level.name);
    return {
        triLevels,
        triLevelsError: levels.error || !triLevels.length
            ? "TRI levels could not be loaded. Existing values will be preserved. Reload to try again."
            : undefined,
        partnerAthletes: partners.data ?? [],
        partnersError: partners.error ? "Club athletes could not be loaded. Reload to try again." : undefined,
        externalPartnerAvailable: !column.error,
        externalAthletes: external.data ?? [],
        externalPartnersError: external.error ? "External athletes could not be loaded. Check read access to external_athletes." : undefined,
    };
}

export async function getAthleteEditor(athleteId: number) {
    const client = await createClient();
    const { data: athlete, error } = await athletes.athleteProfile(client, athleteId);
    if (error) return null;

    const [pairing, coaches, options] = await Promise.all([
        resolveSynchroPartner(client, athlete),
        listCoaches(client, "id"),
        getAthleteOptions(client),
    ]);
    const inferredPartner = pairing.inferred ? pairing.partner : null;
    return {
        athlete: {
            id: athlete.id,
            name: athlete.name,
            level: athlete.level,
            coach_id: athlete.coach_id,
            date_of_birth: athlete.date_of_birth,
            gender: athlete.gender,
            dmt_level: athlete.dmt_level,
            syn_level: athlete.syn_level || inferredPartner?.syn_level || null,
            synchro_partner_id: inferredPartner?.id ?? athlete.synchro_partner_id,
            external_synchro_partner_id: athlete.external_synchro_partner_id ?? null,
        },
        coaches: coaches.data ?? [],
        ...options,
    };
}

export async function saveProfile(client: SupabaseClient, input: EditAthleteInput, athleteId?: number) {
    const { events, coachId, name, level, gender, dateOfBirth } = input;
    const validationError = eventValidation(events, athleteId);
    if (validationError) throw new ServiceError("invalid", validationError);

    const column = await athletes.externalPartnerColumn(client);
    if (column.error && events.partnerType === "external") {
        throw new ServiceError("conflict", "External partner access is unavailable. Reload and check database permissions.");
    }

    const resolved = await prepareEventPayload(events, client, !column.error);
    const { data, error } = await athletes.saveAthlete(client, {
        name,
        level,
        coach_id: coachId,
        date_of_birth: dateOfBirth || null,
        gender: gender || null,
        ...resolved.payload,
    }, athleteId);

    if (error) {
        // Keep the newly created partner ID so a retry does not create a duplicate.
        if (events.externalPartnerId === "new" && resolved.events.externalPartnerId !== "new") {
            return { id: null, events: resolved.events, warning: "Partner added, but the athlete could not be saved. Retry saving the athlete." };
        }
        throw error;
    }
    const warning = athleteId === undefined ? await createStarterPlan(client, data.id, level) : null;
    return { id: data.id, events: resolved.events, warning };
}

export async function removeAthlete(client: SupabaseClient, athleteId: number) {
    const { data, error } = await athletes.deleteAthlete(client, athleteId);
    if (error) throw error;
    return { id: data.id };
}
