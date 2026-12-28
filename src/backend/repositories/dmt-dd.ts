import type { SupabaseClient } from "@supabase/supabase-js";
import type { DDLookupEntry } from "@/domain/trampoline/dd";

export async function loadDmtDDLookup(client: SupabaseClient) {
    const { data, error } = await client.from("dmt_dd_lookup").select("fig_code, difficulty");
    return {
        entries: (data ?? []) as DDLookupEntry[],
        error: error || !data?.length ? "Automatic DMT DD is unavailable. Check that dmt_dd_lookup is populated and readable by the app." : null,
    };
}
