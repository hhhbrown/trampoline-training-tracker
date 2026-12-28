import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { planSchema } from "@/backend/validators/plans";
import { createStarterPlan, savePlan } from "@/backend/services/plans";

const row = { id: 10, name: "Optional", target: 3 };

test("plan requests require whole turn counts and unique persisted row IDs", () => {
    const plan = { planId: 7, items: [row], deletedIds: [] };
    assert.ok(planSchema.safeParse(plan).success);
    assert.ok(planSchema.safeParse({ ...plan, items: [{ ...row, id: null }] }).success);
    assert.ok(!planSchema.safeParse({ ...plan, deletedIds: [10] }).success);
    assert.ok(!planSchema.safeParse({ ...plan, items: [row, row] }).success);
    for (const target of [null, -1, 0, 1.5, 2_147_483_648]) {
        assert.ok(!planSchema.safeParse({ ...plan, items: [{ ...row, target }] }).success);
    }
});

test("a stale plan ID or foreign row ID fails before any writes", async () => {
    const client = {
        from(table: string) {
            const query = {
                select: () => query,
                eq: () => query,
                maybeSingle: () => ({ data: { id: 7 } }),
                order: () => query,
                data: [row],
            };
            assert.ok(table === "plans" || table === "plan_items");
            return query;
        },
    } as unknown as SupabaseClient;

    for (const change of [{ planId: 8 }, { deletedIds: [11] }, { items: [{ ...row, id: 12 }] }]) {
        const input = { planId: 7, items: [row], deletedIds: [], ...change };
        await assert.rejects(savePlan(client, 1, input), { code: "conflict" });
    }
});

test("starter plans skip compulsory turns for seniors and preserve row order", async () => {
    for (const level of ["Senior", "Level 4"]) {
        let added: { plan_id: number; name: string; sort_order: number }[] = [];
        const client = {
            from(table: string) {
                if (table === "plans") {
                    return { insert: () => ({ select: () => ({ single: () => ({ data: { id: 7 } }) }) }) };
                }
                assert.equal(table, "plan_items");
                return { insert: (rows: typeof added) => { added = rows; return { error: null }; } };
            },
        } as unknown as SupabaseClient;
        assert.equal(await createStarterPlan(client, 1, level), null);
        const expected = level === "Senior" ? ["Daily Drills", "Optional"] : ["Daily Drills", "Compulsory", "Optional"];
        assert.deepEqual(added.map(row => row.name), expected);
        assert.ok(added.every((row, i) => row.plan_id === 7 && row.sort_order === i));
    }
});
