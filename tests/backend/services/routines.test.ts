import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { routineSchema, type RoutineInput } from "@/backend/validators/routines";
import { emptyDmtSet } from "@/domain/dmt/dmt-sets";
import { updateRoutines } from "@/backend/services/routines";

const input: RoutineInput = {
    compulsory: "Level 5+",
    customCompulsory: "  tuck ",
    skills: "",
    notes: "",
    optionals: [
        { slot: "a", value: "43", manualDD: null },
        { slot: "b", value: "43", manualDD: "1.25" },
    ],
    synchro: null,
    dmtSets: [],
};

function mockClub() {
    const writes: { table: string; values: Record<string, unknown> }[] = [];
    const client = createClient("https://example.supabase.co", "test", {
        auth: { autoRefreshToken: false, persistSession: false },
        global: {
            fetch: async (url, init) => {
                const request = new URL(String(url));
                const table = request.pathname.split("/").at(-1)!;
                if (init?.method === "GET") {
                    if (table === "athletes" && request.searchParams.has("id") && !request.searchParams.has("synchro_partner_id")) {
                        return Response.json({ id: 7, level: "Junior", dmt_level: "Senior" });
                    }
                    if (table === "dd_lookup") return Response.json([{ fig_code: "43", difficulty: 0.8 }]);
                    return Response.json([]);
                }

                writes.push({ table, values: JSON.parse(String(init?.body)) });
                if (table === "dmt_pass_skills") {
                    return Response.json({ message: "private database error" }, { status: 400 });
                }
                return Response.json({ id: table === "dmt_sets" ? 11 : 21 });
            },
        },
    });
    return { client, writes };
}

test("routine validation rejects invalid manual difficulty and incomplete DMT passes", () => {
    const invalidDD = { ...input.optionals[0], manualDD: "-0.1" };
    assert.equal(routineSchema.safeParse({ ...input, optionals: [invalidDD, input.optionals[1]] }).success, false);
    const draft = emptyDmtSet("Senior");
    draft.passes[0].firstCode = "43";
    assert.equal(routineSchema.safeParse({ ...input, dmtSets: [draft] }).success, false);
});

test("routine saves calculate DD on the server and preserve manual overrides", async () => {
    const { client, writes } = mockClub();
    const result = await updateRoutines(client, 7, input);
    assert.equal(result.error, null);
    assert.equal(writes[0].values.athlete_id, 7);
    assert.equal(writes[0].values.optional_a_difficulty, 0.8);
    assert.equal(writes[0].values.optional_b_difficulty, 1.25);
    assert.equal(writes[0].values.custom_compulsory, "tuck");
});

test("a DMT pass outside this athlete's sets stops the save before any write", async () => {
    const { client, writes } = mockClub();
    const draft = emptyDmtSet("Senior");
    draft.passes[0].id = 999;
    const result = await updateRoutines(client, 7, { ...input, dmtSets: [draft] });
    assert.ok(result.conflict);
    assert.deepEqual(writes, []);
});

test("a partial save returns the created set and pass IDs for retries", async () => {
    const { client } = mockClub();
    const draft = emptyDmtSet("Senior");
    draft.passes[0].firstCode = "43";
    draft.passes[0].dismountCode = "43";
    const result = await updateRoutines(client, 7, { ...input, dmtSets: [draft] });
    assert.match(result.error ?? "", /may have saved/);
    assert.equal(result.dmtSets?.[0].id, 11);
    assert.equal(result.dmtSets?.[0].passes[0].id, 21);
});
