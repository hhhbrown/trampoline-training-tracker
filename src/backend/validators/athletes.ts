import { z } from "zod";

const partnerId = z.union([z.literal(""), z.string().regex(/^[1-9]\d*$/).refine(id => Number.isSafeInteger(Number(id)))]);

export const athleteSchema = z.strictObject({
    name: z.string().trim().min(1, "Enter the athlete’s name."),
    level: z.string(),
    dateOfBirth: z.union([z.literal(""), z.iso.date()]),
    gender: z.string().trim(),
    events: z.strictObject({
        dmtLevel: z.string(),
        synLevel: z.string(),
        partnerType: z.enum(["none", "club", "external"]),
        partnerId,
        externalPartnerId: z.union([partnerId, z.literal("new")]),
        externalName: z.string(),
        externalClub: z.string(),
    }),
});

export const editAthleteSchema = athleteSchema.extend({ coachId: z.int().positive() });

export type AthleteInput = z.infer<typeof athleteSchema>;
export type EditAthleteInput = z.infer<typeof editAthleteSchema>;
