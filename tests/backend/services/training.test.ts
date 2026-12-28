import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { prepareTraining, type TrainingInput } from "@/domain/training/training";
import { saveTraining } from "@/backend/services/training";

const input: TrainingInput = {
    athleteId: 7,
    planItems: [
        { id: 1, name: "Compulsory", target: 3 },
        { id: 2, name: "Optional", target: 2 },
        { id: 3, name: "Optional A", target: 4 },
    ],
    checkedItems: [1, 2],
    actualAttempts: { 2: "1" },
    attempts: { 2: "5" },
    optionalRoutines: [{ planItemName: "optional a", hasSkills: true, difficulty: 4 }],
    tenBounceSeconds: "15",
    showHighestIndividualBounce: true,
    highestIndividualBounce: "1.75",
    comments: "  practice  ",
};

test("only checked items contribute, with suggested defaults and generic optional credit", () => {
    const result = prepareTraining(input, "2026-01-01T00:00:00Z");
    assert.equal(result.error, null);
    assert.deepEqual(result.progressRows.map(row => row.completed_count), [3, 1]);
    assert.equal(result.progressRows[0].plan_item_counts?.[1].attempts, 5);
    assert.equal(result.bounce?.notes, "practice");
    assert.equal(result.bounce?.highest_indv_bounce, 1.75);
    assert.equal(result.bounce?.recorded_at, result.progressRows[0].recorded_at);
});

test("invalid counts and incomplete bounce records stop before database access", async () => {
    for (const change of [{ actualAttempts: { 1: "11" } }, { tenBounceSeconds: "" }]) {
        await assert.rejects(saveTraining({} as SupabaseClient, { ...input, ...change }), { code: "invalid" });
    }
});

test("a failed bounce write leaves the draft intact", async () => {
    const writes: string[] = [];
    const client = {
        from(table: string) {
            writes.push(table);
            return { insert: async () => ({ error: table === "ten_bounce_records" ? { message: "failed" } : null }) };
        },
    } as unknown as SupabaseClient;
    await assert.rejects(saveTraining(client, input), /Progress saved, but bounce data failed/);
    assert.deepEqual(writes, ["routine_progress", "ten_bounce_records"]);
});

test("generic turns go to the configured routine before a completed empty slot", () => {
    const result = prepareTraining({
        ...input,
        checkedItems: [2, 3],
        optionalRoutines: [
            { planItemName: "optional a", hasSkills: false, difficulty: null },
            { planItemName: "optional b", hasSkills: true, difficulty: 5 },
        ],
    }, "2026-01-01T00:00:00Z");

    assert.equal(result.error, null);
    assert.deepEqual(result.progressRows.map(row => row.completed_count), [0, 1, 4]);
    assert.deepEqual(result.progressRows[0].plan_item_counts?.map(item => item.difficulty), [5, null]);
});

test("generic turns still count without a configured routine", () => {
    const result = prepareTraining({ ...input, optionalRoutines: [] }, "2026-01-01T00:00:00Z");
    assert.equal(result.error, null);
    assert.deepEqual(result.progressRows.map(row => row.completed_count), [3, 1]);
});
