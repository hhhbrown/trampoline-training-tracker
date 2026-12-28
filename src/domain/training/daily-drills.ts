export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export type DailyDrillEntry = { id: number; coach_id: number; day_of_week: number; exercise: string };
export type EditableDrill = DailyDrillEntry & { isNew?: boolean };

export function validateDailyDrills(entries: EditableDrill[]) {
    if (entries.some((entry) => !entry.exercise.trim())) return "Every drill needs a name.";
    if (entries.some((entry) => !Number.isInteger(entry.day_of_week) || entry.day_of_week < 1 || entry.day_of_week > 7)) return "Choose a day from Monday to Sunday.";
    return null;
}

export type ConditioningEntry = DailyDrillEntry & {
    sets: number;
    reps: number;
    sort_order: number;
};

export type EditableExercise = EditableDrill & {
    sets: number | null;
    reps: number | null;
    sort_order: number | null;
};
