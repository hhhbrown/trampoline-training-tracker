import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { trainingSchema } from "@/backend/validators/training";
import { editDraft, submitTraining } from "@/backend/services/training";

const submission = {
    checkedItems: [10],
    actualAttempts: {},
    attempts: { 10: "5" },
    comments: "",
    tenBounceSeconds: "",
    highestIndividualBounce: "",
};

function mockPlan() {
    const writes: { table: string; payload: unknown }[] = [];
    const client = createClient("https://example.invalid", "test", {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
            fetch: async (url, init) => {
                const table = new URL(String(url)).pathname.split("/").at(-1)!;
                if (init?.method !== "GET") {
                    writes.push({ table, payload: JSON.parse(String(init?.body)) });
                    return new Response(null, { status: 204 });
                }
                switch (table) {
                    case "athletes": return Response.json({ id: 7, coach_id: 2, level: "Senior" });
                    case "plans": return Response.json([{ id: 4 }]);
                    case "plan_items": return Response.json([
                        { id: 10, name: "Optional A", target: 3 },
                        { id: 11, name: "Compulsory", target: 4 },
                    ]);
                    case "routines": return Response.json([{ optional_a_difficulty: 5.6 }]);
                    default: throw new Error("Unexpected read");
                }
            },
        },
    });
    return { client, writes };
}

test("the athlete cannot supply server-owned plan targets, identity or difficulty", () => {
    assert.ok(trainingSchema.safeParse(submission).success);
    for (const extra of [{ planItems: [] }, { athleteId: 20 }, { optionalRoutines: [] }, { checkedItems: [10, 10] }]) {
        assert.ok(!trainingSchema.safeParse({ ...submission, ...extra }).success);
    }
});

test("wrong group, hidden turns and unrelated items fail before writing the draft or progress", async () => {
    const { client, writes } = mockPlan();
    await assert.rejects(submitTraining(client, 3, 7, submission), { code: "missing" });
    await assert.rejects(submitTraining(client, 2, 7, { ...submission, checkedItems: [11] }), { code: "conflict" });
    await assert.rejects(editDraft(client, 2, 7, { itemId: 99, attempts: 3 }), { code: "conflict" });
    assert.deepEqual(writes, []);
});

test("submission uses stored target and difficulty, then clears the draft", async () => {
    const { client, writes } = mockPlan();
    await submitTraining(client, 2, 7, submission);
    assert.deepEqual(writes.map(write => write.table), ["routine_progress", "training_logs"]);
    const rows = writes[0].payload;
    assert.ok(Array.isArray(rows));
    assert.deepEqual(rows[0].plan_item_counts, [{
        plan_item_id: 10, name: "Optional A", suggested: 3, actual: 3, attempts: 5, difficulty: 5.6,
    }]);
    assert.equal(rows[1].athlete_id, 7);
    assert.equal(rows[1].completed_count, 3);
    assert.equal(rows[1].difficulty, 5.6);
});
