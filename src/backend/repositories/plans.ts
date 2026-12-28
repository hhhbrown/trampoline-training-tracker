import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlanInput } from "@/backend/validators/plans";

export function planOwner(client: SupabaseClient, athleteId: number) {
    return client.from("athletes").select("id, name, level, coach_id").eq("id", athleteId).single();
}

export function copyCandidates(client: SupabaseClient, coachId: number, athleteId: number) {
    return client.from("athletes").select("id, name").eq("coach_id", coachId).neq("id", athleteId).order("name");
}

export function findPlan(client: SupabaseClient, athleteId: number) {
    return client.from("plans").select("id").eq("athlete_id", athleteId).maybeSingle();
}

export function planRows(client: SupabaseClient, planId: number) {
    return client.from("plan_items").select("id, name, target").eq("plan_id", planId).order("sort_order").order("id");
}

export function createPlan(client: SupabaseClient, athleteId: number) {
    return client.from("plans").insert({ athlete_id: athleteId, week: "Week 1" }).select("id").single();
}

export function insertStarterRows(client: SupabaseClient, planId: number, names: string[]) {
    return client.from("plan_items").insert(names.map((name, sort_order) => ({
        plan_id: planId, name, target: null, sort_order,
    })));
}

export function deleteRows(client: SupabaseClient, planId: number, ids: number[]) {
    return client.from("plan_items").delete().eq("plan_id", planId).in("id", ids);
}

export function updateRow(client: SupabaseClient, planId: number, id: number, values: {
    name: string | null;
    target: number;
    sort_order: number;
}) {
    return client.from("plan_items").update(values).eq("plan_id", planId).eq("id", id).select("id").single();
}

export function insertRows(client: SupabaseClient, planId: number, items: PlanInput["items"]) {
    const rows = items.flatMap(({ id, name, target }, sort_order) =>
        id === null ? [{ plan_id: planId, name, target, sort_order }] : []
    );
    return client.from("plan_items").insert(rows);
}
