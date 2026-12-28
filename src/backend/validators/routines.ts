import { z } from "zod";
import { MAX_DMT_SETS, dmtValidation } from "@/domain/dmt/dmt-sets";
import { optionalSlots } from "@/domain/trampoline/trampoline-optionals";

const id = z.int().positive().nullable();
const manualDifficulty = z.string().refine(
    value => value.trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0,
    "Enter a valid DD of 0 or more.",
).nullable();

const dmtSet = z.object({
    id,
    name: z.string().optional(),
    passes: z.array(z.object({
        id,
        passNumber: z.int().min(1).max(4),
        firstPlacement: z.enum(["mount", "spotter"]),
        firstCode: z.string(),
        dismountCode: z.string(),
    })).min(2).max(4),
}).superRefine((set, ctx) => {
    const message = dmtValidation(set);
    if (message) ctx.addIssue({ code: "custom", message });
});

export const routineSchema = z.object({
    compulsory: z.string(),
    customCompulsory: z.string(),
    skills: z.string(),
    notes: z.string(),
    optionals: z.array(z.object({
        slot: z.enum(optionalSlots),
        value: z.string(),
        manualDD: manualDifficulty,
    })).min(2).max(4),
    synchro: z.object({
        id,
        athleteId: id,
        name: z.string(),
        skills: z.string(),
        manualDifficulty,
        notes: z.string(),
    }).nullable(),
    dmtSets: z.array(dmtSet).max(MAX_DMT_SETS),
});

export type RoutineInput = z.infer<typeof routineSchema>;
