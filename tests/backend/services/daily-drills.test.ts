import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { getDailyDrills } from "@/backend/services/schedule";

function mockDrills(rows: { exercise: string }[] | null) {
    const requests: URL[] = [];
    const client = createClient("https://example.supabase.co", "test", {
        auth: { autoRefreshToken: false, persistSession: false },
        global: {
            fetch: async url => {
                requests.push(new URL(String(url)));
                return rows === null
                    ? Response.json({ message: "read failed" }, { status: 403 })
                    : Response.json(rows);
            },
        },
    });
    return { client, requests };
}

test("daily drills follow Vancouver midnight and query the selected coach’s turns in ID order", async () => {
    for (const [instant, date, day, weekday] of [
        ["2025-01-06T07:59:59Z", "2025-01-05", "Sunday", 7],
        ["2025-01-06T08:00:00Z", "2025-01-06", "Monday", 1],
        ["2025-07-07T06:59:59Z", "2025-07-06", "Sunday", 7],
        ["2025-07-07T07:00:00Z", "2025-07-07", "Monday", 1],
    ] as const) {
        const { client, requests } = mockDrills([{ exercise: "Tuck jumps" }, { exercise: "Back drops" }]);
        const drills = await getDailyDrills(client, 42, new Date(instant));

        assert.deepEqual(drills, { date, day, exercises: ["Tuck jumps", "Back drops"] }, instant);
        assert.equal(requests.length, 1);
        const { pathname, searchParams } = requests[0];
        assert.equal(pathname, "/rest/v1/daily_drills");
        assert.equal(searchParams.get("coach_id"), "eq.42");
        assert.equal(searchParams.get("day_of_week"), `eq.${weekday}`);
        assert.equal(searchParams.get("order"), "id.asc");
    }
});

test("a day without scheduled drills returns an empty list", async () => {
    const { client } = mockDrills([]);
    const drills = await getDailyDrills(client, 8, new Date("2025-01-08T20:00:00Z"));
    assert.deepEqual(drills, { date: "2025-01-08", day: "Wednesday", exercises: [] });
});

test("a failed drill query preserves the training date and signals unavailable exercises", async () => {
    const { client } = mockDrills(null);
    const drills = await getDailyDrills(client, 8, new Date("2025-01-08T20:00:00Z"));
    assert.deepEqual(drills, { date: "2025-01-08", day: "Wednesday", exercises: null });
});
