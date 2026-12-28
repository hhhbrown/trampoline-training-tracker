import { z } from "zod";
import { MAX_ACTUAL_COUNT, MAX_ATTEMPTS } from "@/domain/training/training";

const itemId = z.int().positive();
const counts = z.record(z.string().regex(/^[1-9]\d*$/), z.string());

export const trainingSchema = z.strictObject({
    checkedItems: z.array(itemId).refine(ids => new Set(ids).size === ids.length, "Duplicate plan item."),
    actualAttempts: counts,
    attempts: counts,
    tenBounceSeconds: z.string(),
    highestIndividualBounce: z.string(),
    comments: z.string(),
});

export const draftSchema = z.union([
    z.strictObject({ itemId, completed: z.boolean(), comments: z.string() }),
    z.strictObject({ itemId, actual: z.int().nonnegative().max(MAX_ACTUAL_COUNT).nullable() }),
    z.strictObject({ itemId, attempts: z.int().nonnegative().max(MAX_ATTEMPTS).nullable() }),
]);

export type TrainingSubmission = z.infer<typeof trainingSchema>;
export type DraftEdit = z.infer<typeof draftSchema>;
