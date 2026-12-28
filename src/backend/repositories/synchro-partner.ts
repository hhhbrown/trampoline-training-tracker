import type { SupabaseClient } from "@supabase/supabase-js";
import { competesInEvent } from "@/domain/athlete-events";

export type SynchroProfile = {
    id: number;
    syn_level: string | null;
    synchro_partner_id: number | null;
    external_synchro_partner_id?: number | null;
};

type Pairing = {
    partner: { id: number; name: string; syn_level: string | null } | null;
    externalPartner?: { id: number; name: string; club: string | null } | null;
    inferred: boolean;
    conflict: boolean;
};

export async function resolveSynchroPartner(supabase: SupabaseClient, athlete: SynchroProfile): Promise<Pairing> {
    if (athlete.external_synchro_partner_id) {
        const { data: externalPartner } = await supabase
            .from("external_athletes")
            .select("id, name, club")
            .eq("id", athlete.external_synchro_partner_id)
            .maybeSingle();

        return { partner: null, externalPartner, inferred: false, conflict: false };
    }

    if (athlete.synchro_partner_id && athlete.synchro_partner_id !== athlete.id) {
        const { data: partner } = await supabase
            .from("athletes")
            .select("id, name, syn_level, synchro_partner_id, external_synchro_partner_id")
            .eq("id", athlete.synchro_partner_id)
            .maybeSingle();

        const otherPartnerId = partner?.synchro_partner_id;
        if (partner?.external_synchro_partner_id || (otherPartnerId && otherPartnerId !== athlete.id)) {
            return { partner: null, inferred: false, conflict: true };
        }
        return { partner, inferred: false, conflict: false };
    }

    // A club pairing can be saved on just the other athlete's profile.
    const { data, error } = await supabase
        .from("athletes")
        .select("id, name, syn_level")
        .eq("synchro_partner_id", athlete.id)
        .neq("id", athlete.id);

    const candidates = (data ?? []).filter(partner => competesInEvent(partner.syn_level));
    const inferred = candidates.length === 1;
    return {
        partner: !error && inferred ? candidates[0] : null,
        inferred,
        conflict: candidates.length > 1,
    };
}
