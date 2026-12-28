import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { athleteSchema, editAthleteSchema } from "@/backend/validators/athletes";
import { saveProfile } from "@/backend/services/athletes";

const profile = {
    name: "Example Athlete",
    level: "Level 4",
    dateOfBirth: "",
    gender: "",
    events: {
        dmtLevel: "", synLevel: "Level 4", partnerType: "club" as const,
        partnerId: "10", externalPartnerId: "", externalName: "", externalClub: "",
    },
};

test("athlete creation takes the coach ID from the URL, edit accepts a validated reassignment", () => {
    assert.ok(athleteSchema.safeParse(profile).success);
    assert.ok(!athleteSchema.safeParse({ ...profile, coachId: 1 }).success);
    assert.ok(editAthleteSchema.safeParse({ ...profile, coachId: 1 }).success);
    assert.ok(!editAthleteSchema.safeParse({ ...profile, coachId: 0 }).success);
    assert.ok(!athleteSchema.safeParse({ ...profile, dateOfBirth: "2024-02-31" }).success);
});

test("the server rejects pairing an athlete with themselves before accessing the database", async () => {
    await assert.rejects(saveProfile({} as SupabaseClient, { ...profile, coachId: 1 }, 10), {
        code: "invalid", message: "Select another club athlete as the synchro partner.",
    });
});

test("a failed profile save returns the new external partner ID for a safe retry", async () => {
    let created = 0;
    let saved = false;
    const client = {
        from(table: string) {
            if (table === "external_athletes") {
                created++;
                return { insert: () => ({ select: () => ({ single: () => ({ data: { id: 42 } }) }) }) };
            }
            assert.equal(table, "athletes");
            const query = {
                select: () => query,
                limit: () => ({ error: null }),
                update: (values: { external_synchro_partner_id: number }) => {
                    assert.equal(values.external_synchro_partner_id, 42);
                    return query;
                },
                eq: () => query,
                single: () => saved ? { data: { id: 10 } } : { error: new Error("failed") },
            };
            return query;
        },
    } as unknown as SupabaseClient;

    const input = {
        ...profile, coachId: 1,
        events: { ...profile.events, partnerType: "external" as const, externalPartnerId: "new", externalName: "Partner" },
    };
    const initial = await saveProfile(client, input, 10);
    assert.equal(initial.id, null);
    assert.equal(initial.events.externalPartnerId, "42");
    saved = true;
    const retry = await saveProfile(client, { ...input, events: initial.events }, 10);
    assert.equal(retry.id, 10);
    assert.equal(created, 1);
});
