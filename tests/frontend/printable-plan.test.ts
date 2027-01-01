import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PrintablePlanSheet from "@/frontend/components/PrintablePlanSheet";

test("printed plans keep the original Daily Drills turn without a drill list", () => {
    const sheet = renderToStaticMarkup(createElement(PrintablePlanSheet, {
        athlete: { id: 7, name: "Example Athlete", level: "Senior", dmt_level: null },
        planItems: [{ id: 1, name: "Daily Drills", target: 1 }],
        routines: null,
        dmtSets: [],
        dmtDDLookup: [],
    }));
    assert.match(sheet, /<td[^>]*>Daily Drills<\/td>/);
    assert.doesNotMatch(sheet, /<th[^>]*>Daily Drills<\/th>/);
    assert.doesNotMatch(sheet, /<ol\b/);
});
