import type { SupabaseClient } from "@supabase/supabase-js";
import type { EditableDrill, EditableExercise } from "@/domain/training/daily-drills";

const drillColumns = "id, coach_id, day_of_week, exercise";
const exerciseColumns = "id, coach_id, day_of_week, exercise, sets, reps, sort_order";

export function loadDrills(client: SupabaseClient, coachId: number) {
    return client.from("daily_drills").select(drillColumns)
        .eq("coach_id", coachId).order("day_of_week").order("id");
}

export function loadDrillsForDay(client: SupabaseClient, coachId: number, dayOfWeek: number) {
    return client.from("daily_drills")
        .select("exercise")
        .eq("coach_id", coachId)
        .eq("day_of_week", dayOfWeek)
        .order("id");
}

export function loadConditioning(client: SupabaseClient, coachId: number) {
    return client.from("conditioning_entries").select(exerciseColumns)
        .eq("coach_id", coachId).order("day_of_week").order("sort_order").order("id");
}

export type ScheduleTable = "daily_drills" | "conditioning_entries";

export async function deleteEntry(client: SupabaseClient, table: ScheduleTable, coachId: number, id: number) {
    const { data, error } = await client.from(table).delete()
        .eq("id", id).eq("coach_id", coachId).select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new Error("This entry could not be deleted. Reload and check your access.");
}

export async function saveEntry(client: SupabaseClient, table: ScheduleTable, coachId: number, entry: EditableDrill | EditableExercise) {
    const values = {
        coach_id: coachId,
        day_of_week: entry.day_of_week,
        exercise: entry.exercise.trim(),
        ...("sets" in entry ? { sets: entry.sets, reps: entry.reps, sort_order: entry.sort_order ?? 0 } : {}),
    };
    const query = entry.isNew
        ? client.from(table).insert(values)
        : client.from(table).update(values).eq("id", entry.id).eq("coach_id", coachId);
    const { data, error } = table === "daily_drills"
        ? await query.select(drillColumns).single()
        : await query.select(exerciseColumns).single();
    if (error || !data) throw new Error(error?.message ?? "Could not save this entry.");
    return data;
}
