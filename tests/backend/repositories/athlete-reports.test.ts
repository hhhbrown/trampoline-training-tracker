import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { findCompetitionAthlete, listDifficultyRules, listMobilityRules, listWagcRules } from "@/backend/repositories/competition";
import { findProgressAthlete, listRoutineProgress } from "@/backend/repositories/progress";

// Exercise Supabase's real query builder with a local transport and no athlete data.
function captureReads() {
    const requests: URLSearchParams[] = [];
    const client = createClient("https://example.invalid", "test-key", {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
            fetch: async (input) => {
                requests.push(new URL(String(input)).searchParams);
                return Response.json([]);
            },
        },
    });
    return { client, requests };
}

test("athlete report queries constrain both the athlete and the coach in the URL", async () => {
    const { client, requests } = captureReads();
    await findCompetitionAthlete(client, 13, 8);
    await findProgressAthlete(client, 13, 8);
    assert.equal(requests.length, 2);
    for (const request of requests) {
        assert.equal(request.get("id"), "eq.13");
        assert.equal(request.get("coach_id"), "eq.8");
    }
});

test("progress queries omit plan item counts when consistency is hidden", async () => {
    const { client, requests } = captureReads();
    await listRoutineProgress(client, 13, false);
    await listRoutineProgress(client, 13, true);
    assert.doesNotMatch(requests[0].get("select")!, /plan_item_counts/);
    assert.match(requests[1].get("select")!, /plan_item_counts/);
});

test("missing competition levels cannot trigger unfiltered rule queries", async () => {
    const { client, requests } = captureReads();
    assert.deepEqual((await listDifficultyRules(client, [])).data, []);
    assert.deepEqual((await listMobilityRules(client, 2027, undefined, "DMT")).data, []);
    assert.equal(requests.length, 0);
});

test("DMT WAGC rules are discipline-specific while legacy trampoline rules use pathway names", async () => {
    const { client, requests } = captureReads();
    await listWagcRules(client, 2026, "DMT");
    await listWagcRules(client, 2026, "TRI");
    assert.equal(requests[0].get("discipline"), "eq.DMT");
    assert.equal(requests[1].get("discipline"), null);
    assert.doesNotMatch(requests[1].get("select")!, /discipline/);
    assert.equal(requests[1].get("pathway_name"), "ilike.%WAGC%");
});
