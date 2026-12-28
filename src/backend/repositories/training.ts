import type { SupabaseClient } from "@supabase/supabase-js";
import type { DraftEdit } from "../validators/training";
import type { prepareTraining } from "@/domain/training/training";

type PreparedTraining = Extract<ReturnType<typeof prepareTraining>, { error: null }>;

export function readLogs(client: SupabaseClient, athleteId: number) {
    return client.from("training_logs")
        .select("plan_item_id, completed, actual_attempts, attempts, comments, created_at")
        .eq("athlete_id", athleteId)
        .order("created_at", { ascending: false });
}

export function writeDraft(client: SupabaseClient, athleteId: number, edit: DraftEdit) {
    const logs = client.from("training_logs");
    if ("completed" in edit) {
        return logs.upsert({
            athlete_id: athleteId,
            plan_item_id: edit.itemId,
            completed: edit.completed,
            comments: edit.comments,
        }, { onConflict: "athlete_id,plan_item_id" });
    }

    const counts = "actual" in edit ? { actual_attempts: edit.actual } : { attempts: edit.attempts };
    return logs.update(counts).eq("athlete_id", athleteId).eq("plan_item_id", edit.itemId);
}

export function insertProgress(client: SupabaseClient, rows: PreparedTraining["progressRows"]) {
    return client.from("routine_progress").insert(rows);
}

export function insertBounce(client: SupabaseClient, bounce: NonNullable<PreparedTraining["bounce"]>) {
    return client.from("ten_bounce_records").insert(bounce);
}

export function clearDraft(client: SupabaseClient, athleteId: number) {
    return client.from("training_logs")
        .update({ completed: false, actual_attempts: null, attempts: null, comments: "" })
        .eq("athlete_id", athleteId);
}
