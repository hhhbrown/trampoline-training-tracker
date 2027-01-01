import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { getRoutineCopies } from "@/backend/services/routines";
import { copyPasses } from "@/domain/routine-copy";
import { emptyDmtSet } from "@/domain/dmt/dmt-sets";

test("copy sources include only visible, populated routines without athlete notes or IDs", async () => {
    const methods: string[] = [];
    const client = createClient("https://example.invalid", "test", {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { fetch: async (url, init) => {
            methods.push(init?.method ?? "GET");
            const request = new URL(String(url));
            if (request.pathname.endsWith("/routines")) {
                return Response.json([{
                    id: 15, notes: "private", skills: "private", compulsory: "Level 5+",
                    custom_compulsory: "Tuck", optional_a: " ", optional_b: "43",
                    optional_b_difficulty: 1.2, optional_c: "hidden",
                }]);
            }
            if (request.searchParams.get("id") === "eq.7") return Response.json({ id: 7, level: "Junior" });
            return Response.json([]);
        } },
    });
    assert.deepEqual(await getRoutineCopies(client, 7), [
        { kind: "compulsory", level: "Level 5+", label: "Custom compulsory", custom: "Tuck" },
        { kind: "optional", slot: "b", label: "Optional B", skills: "43", difficulty: 1.2 },
    ]);
    assert.ok(methods.every(method => method === "GET"));
});

test("DMT copies retain destination identifiers and reject incompatible pass counts", () => {
    const target = emptyDmtSet();
    target.id = 42;
    target.passes[0].id = 23;
    const source = target.passes.map(pass => ({ ...pass, id: 99, firstCode: "43", dismountCode: "8--o" }));
    const result = copyPasses(target, source);
    assert.equal(result.id, 42);
    assert.equal(result.passes[0].id, 23);
    assert.equal(result.passes[0].firstCode, "43");
    assert.equal(target.passes[0].firstCode, "");
    assert.throws(() => copyPasses(target, source.slice(1)), /pass counts/);
});
