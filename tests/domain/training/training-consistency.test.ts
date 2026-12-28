import assert from "node:assert/strict";
import test from "node:test";
import { consistencyPercent } from "@/domain/training/training-consistency";

test("consistency distinguishes no attempts from misses and rounds to whole percentages", () => {
    assert.equal(consistencyPercent({ actual: 0, attempts: 0 }), null);
    assert.equal(consistencyPercent({ actual: 0, attempts: 3 }), 0);
    assert.equal(consistencyPercent({ actual: 2, attempts: 3 }), 67);
});
