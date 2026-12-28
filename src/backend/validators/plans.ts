import { z } from "zod";

const id = z.int().positive();

export const planSchema = z.strictObject({
    planId: id,
    items: z.array(z.strictObject({
        id: id.nullable(), // Unsaved editor rows have no database ID.
        name: z.string().nullable(),
        target: z.int().positive().max(2_147_483_647),
    })),
    deletedIds: z.array(id),
}).refine(({ items, deletedIds }) => {
    const ids = [...deletedIds, ...items.flatMap(item => item.id === null ? [] : [item.id])];
    return ids.length === new Set(ids).size;
}, "Each existing row can only be edited or deleted once.");

export type PlanInput = z.infer<typeof planSchema>;
