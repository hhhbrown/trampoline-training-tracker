import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/backend/supabase";
import { validateDailyDrills, type EditableDrill, type EditableExercise } from "@/domain/training/daily-drills";
import { ServiceError } from "../errors";
import { coachName } from "../repositories/directory";
import { deleteEntry, loadConditioning, loadDrills, saveEntry, type ScheduleTable } from "../repositories/schedule";

export async function getDrills(coachId: number) {
    const client = await createClient();
    const [coach, entries] = await Promise.all([coachName(client, coachId), loadDrills(client, coachId)]);
    return { coach: coach.data, entries: entries.data };
}

export async function getConditioning(coachId: number) {
    const client = await createClient();
    const [coach, entries] = await Promise.all([coachName(client, coachId), loadConditioning(client, coachId)]);
    return { coach: coach.data, entries: entries.data };
}

export async function saveWeek(
    client: SupabaseClient,
    table: ScheduleTable,
    coachId: number,
    { entries, deletedIds }: { entries: (EditableDrill | EditableExercise)[]; deletedIds: number[] },
) {
    const validation = validateDailyDrills(entries);
    if (validation) throw new ServiceError("invalid", validation);
    if (entries.some(entry => entry.coach_id !== coachId || (entry.isNew ? entry.id >= 0 : entry.id <= 0))) {
        throw new ServiceError("invalid", "Invalid schedule entry.");
    }
    const ids = [...entries.map(entry => entry.id), ...deletedIds];
    if (new Set(ids).size !== ids.length) throw new ServiceError("invalid", "Duplicate schedule entry.");

    // Preserve generated IDs and remove confirmed deletions, even when the next write fails.
    const updated = [...entries];
    let deleted = 0;
    try {
        for (const id of deletedIds) {
            await deleteEntry(client, table, coachId, id);
            deleted++;
        }
        for (const [index, entry] of entries.entries()) {
            updated[index] = await saveEntry(client, table, coachId, entry);
        }
        return { entries: updated, deletedIds: [], incomplete: false };
    } catch {
        return { entries: updated, deletedIds: deletedIds.slice(deleted), incomplete: true };
    }
}
