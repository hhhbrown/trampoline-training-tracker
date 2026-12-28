import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_DMT_SETS, dmtSetDraft, emptyDmtSet, dmtValidation, dmtSkillRows, type DmtSetDraft, type DmtSetRecord } from "@/domain/dmt/dmt-sets";

export async function loadDmtSets(client: SupabaseClient, athleteId: number, level?: string | null) {
    const { data, error } = await client.from("dmt_sets")
        .select("id, name, dmt_passes(id, pass_number, dmt_pass_skills(position, placement, fig_code))")
        .eq("athlete_id", athleteId).order("id");
    if (error) return { drafts: [emptyDmtSet(level)], error: "DMT sets could not be loaded. Check access to dmt_sets, dmt_passes, and dmt_pass_skills." };
    try {
        const records = (data ?? []) as DmtSetRecord[];
        return { drafts: records.length ? records.slice(0, MAX_DMT_SETS).map((record, index) => dmtSetDraft({ ...record, name: record.name || `Set ${index + 1}` }, level)) : [emptyDmtSet(level)], error: null };
    } catch (error) { return { drafts: [emptyDmtSet(level)], error: error instanceof Error ? error.message : "DMT sets could not be loaded." }; }
}

export async function loadDmtSet(client: SupabaseClient, athleteId: number, level?: string | null) {
    const result = await loadDmtSets(client, athleteId, level);
    return { draft: result.drafts[0], error: result.error };
}

export async function saveDmtSet(client: SupabaseClient, athleteId: number, draft: DmtSetDraft, onProgress: (draft: DmtSetDraft) => void, persistEmpty = false) {
    const validation = dmtValidation(draft);
    if (validation) throw new Error(validation);
    let current = { ...draft, passes: draft.passes.map((pass) => ({ ...pass })) };
    if (!persistEmpty && current.id == null && current.passes.every((pass) => !pass.firstCode.trim())) return;
    if (current.id == null) {
        const { data, error } = await client.from("dmt_sets").insert({ athlete_id: athleteId, name: draft.name || "Set 1" }).select("id").single();
        if (error) throw new Error(error.message);
        current = { ...current, id: data.id };
        onProgress(current);
    }
    for (const [index, original] of current.passes.entries()) {
        let pass = original;
        if (!pass.firstCode.trim()) {
            if (pass.id != null) {
                const { error } = await client.from("dmt_pass_skills").delete().eq("pass_id", pass.id);
                if (error) throw new Error(error.message);
            }
            continue;
        }
        if (pass.id == null) {
            const { data, error } = await client.from("dmt_passes").insert({ athlete_id: athleteId, set_id: current.id, pass_number: pass.passNumber, name: `Pass ${pass.passNumber}` }).select("id").single();
            if (error) throw new Error(error.message);
            pass = { ...pass, id: data.id };
            current = { ...current, passes: current.passes.map((row, i) => i === index ? pass : row) };
            onProgress(current);
        }
        const { error } = await client.from("dmt_pass_skills").upsert(dmtSkillRows({ ...pass, id: pass.id! }), { onConflict: "pass_id,position" });
        if (error) throw new Error(error.message);
    }
}
