import { cache } from "react";
import { createClient } from "@/backend/supabase";
import { resolveSynchroPartner as resolve, type SynchroProfile } from "@/backend/repositories/synchro-partner";

export type { SynchroProfile };

export const resolveSynchroPartner = cache(async (athlete: SynchroProfile) => {
    return resolve(await createClient(), athlete);
});
