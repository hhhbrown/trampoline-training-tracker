import type { SupabaseClient } from "@supabase/supabase-js";
import { ServiceError } from "../errors";
import * as plans from "@/backend/repositories/plans";
import type { PlanInput } from "@/backend/validators/plans";
import { hasTrampolineCompulsory } from "@/domain/trampoline/competition-compulsory";
import { createClient } from "@/backend/supabase";

export async function getPlanEditor(athleteId: number) {
    const client = await createClient();
    const [{ data: athlete }, { data: plan }] = await Promise.all([
        plans.planOwner(client, athleteId),
        plans.findPlan(client, athleteId),
    ]);
    if (!athlete || !plan) return null;

    const [items, candidates] = await Promise.all([
        plans.planRows(client, plan.id),
        plans.copyCandidates(client, athlete.coach_id, athleteId),
    ]);
    if (items.error) throw new Error("Unable to load plan items.");

    return {
        athlete,
        planId: plan.id,
        planItems: items.data,
        copyAthletes: candidates.data ?? [],
        copyAthletesError: candidates.error ? "Unable to load athletes for copying. Reload to try again." : undefined,
    };
}

export async function getCopySource(client: SupabaseClient, athleteId: number) {
    const { data: plan, error } = await plans.findPlan(client, athleteId);
    if (error) throw error;
    if (!plan) throw new ServiceError("missing", "This athlete has no daily plan to copy.");

    const rows = await plans.planRows(client, plan.id);
    if (rows.error) throw rows.error;
    return rows.data.map(({ name, target }) => ({ name, target }));
}

export async function createStarterPlan(client: SupabaseClient, athleteId: number, level: string) {
    const { data: plan, error } = await plans.createPlan(client, athleteId);
    if (error) return "Athlete added, but the daily plan could not be created.";

    const names = ["Daily Drills"];
    if (hasTrampolineCompulsory(level)) names.push("Compulsory");
    names.push("Optional");

    const result = await plans.insertStarterRows(client, plan.id, names);
    return result.error ? "Athlete added, but the daily plan is empty. Add turns in the plan editor." : null;
}

export async function savePlan(client: SupabaseClient, athleteId: number, input: PlanInput) {
    const { data: plan, error } = await plans.findPlan(client, athleteId);
    if (error) throw error;
    if (plan?.id !== input.planId) throw new ServiceError("conflict", "The plan has changed. Reload before saving.");

    const rows = await plans.planRows(client, plan.id);
    if (rows.error) throw rows.error;
    const existing = new Set(rows.data.map(row => row.id));
    const { deletedIds, items } = input;
    if (deletedIds.some(id => !existing.has(id)) || items.some(item => item.id !== null && !existing.has(item.id))) {
        throw new ServiceError("conflict", "One or more rows no longer belong to this plan. Reload before saving.");
    }

    // Only touch submitted rows. Some levels hide earlier turns in the editor.
    for (const [position, { id, name, target }] of items.entries()) {
        if (id === null) continue;
        const result = await plans.updateRow(client, plan.id, id, { name, target, sort_order: position });
        if (result.error) throw result.error;
    }
    if (deletedIds.length) {
        const result = await plans.deleteRows(client, plan.id, deletedIds);
        if (result.error) throw result.error;
    }
    if (items.some(item => item.id === null)) {
        const result = await plans.insertRows(client, plan.id, items);
        if (result.error) throw result.error;
    }
    return { id: plan.id };
}
