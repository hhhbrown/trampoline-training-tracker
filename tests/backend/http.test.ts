import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { coachEmail, hasCoachSession } from "@/backend/auth";
import { patchDraft, postTraining } from "@/backend/controllers/training";
import { updatePlan } from "@/backend/controllers/plans";
import { ServiceError } from "@/backend/errors";
import { respond } from "@/backend/http";

const url = "https://tracker.example/api/coaches/2/athletes/7/training";
const context = { params: Promise.resolve({ coachId: "2", athleteId: "7" }) };

function jsonRequest(body: string, origin = "https://tracker.example") {
    return new Request(url, { method: "POST", headers: { "Content-Type": "application/json", origin }, body });
}

test("coach access requires a verified session for the configured club account", async () => {
    function session(email?: string, error = false) {
        const getUser = async () => ({ data: { user: email ? { email } : null }, error });
        return { auth: { getUser } } as unknown as SupabaseClient;
    }
    assert.equal(await hasCoachSession(session()), false);
    assert.equal(await hasCoachSession(session("somebody@example.invalid")), false);
    assert.equal(await hasCoachSession(session(coachEmail, true)), false);
    assert.equal(await hasCoachSession(session(coachEmail)), true);
});

test("unsafe route IDs are rejected before starting a coach session", async () => {
    for (const athleteId of ["0", "-1", "3.2", "1e2", "9007199254740992"]) {
        const response = await updatePlan(jsonRequest("{}"), { params: Promise.resolve({ athleteId }) });
        assert.equal(response.status, 400);
    }
});

test("training endpoints reject cross-origin writes, non-JSON input and malformed data", async () => {
    assert.equal((await postTraining(jsonRequest("{}", "https://other.example"), context)).status, 403);
    assert.equal((await postTraining(new Request(url, { method: "POST", body: "{}" }), context)).status, 415);
    assert.equal((await postTraining(jsonRequest("{"), context)).status, 400);
    assert.equal((await patchDraft(jsonRequest('{"itemId":1,"actual":11}'), context)).status, 400);
});

test("service failures map to public HTTP errors without exposing raw database messages", async t => {
    t.mock.method(console, "error", () => {});
    const conflict = await respond(jsonRequest("{}"), async () => { throw new ServiceError("conflict", "Reload."); });
    assert.equal(conflict.status, 409);
    assert.deepEqual(await conflict.json(), { error: "Reload." });
    const failure = await respond(jsonRequest("{}"), async () => { throw new Error("private message"); });
    assert.equal(failure.status, 500);
    assert.doesNotMatch(await failure.text(), /private message/);
});

test("same-origin requests use the browser host even if Next normalizes the internal URL", async () => {
    const request = new Request("http://localhost:3000/api/coach/session", {
        method: "POST",
        headers: { host: "tracker.example", origin: "https://tracker.example", "x-forwarded-proto": "https" },
    });
    assert.equal((await respond(request, async () => ({}))).status, 200);
    request.headers.set("sec-fetch-site", "cross-site");
    assert.equal((await respond(request, async () => ({}))).status, 403);
});
