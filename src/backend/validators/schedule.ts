import { z } from "zod";

const drill = z.strictObject({
    id: z.int(),
    coach_id: z.int().positive(),
    day_of_week: z.int().min(1).max(7),
    exercise: z.string().trim().min(1, "Enter an exercise name."),
    isNew: z.boolean().optional(),
});

const exercise = drill.extend({
    sets: z.int().positive(),
    reps: z.int().positive(),
    sort_order: z.int().nonnegative().nullable(),
});

const deletedIds = z.array(z.int().positive());
export const drillWeek = z.strictObject({ entries: z.array(drill), deletedIds });
export const conditioningWeek = z.strictObject({ entries: z.array(exercise), deletedIds });
