export type PlanItemCount = {
    plan_item_id: number;
    name: string | null;
    actual: number;
    attempts: number;
    difficulty?: number | null;
};

export type ConsistencySession = {
    id: number;
    recorded_at: string;
    plan_item_counts?: PlanItemCount[] | null;
};

export function hasUsableAttempts(item: PlanItemCount) {
    return Number.isSafeInteger(item.actual) && item.actual >= 0 &&
        Number.isSafeInteger(item.attempts) && item.attempts > 0 && item.attempts >= item.actual;
}

export function summarizeConsistency(items: PlanItemCount[]) {
    return items.reduce((totals, item) => {
        if (hasUsableAttempts(item)) {
            totals.actual += item.actual;
            totals.attempts += item.attempts;
        } else {
            totals.needsReview++;
        }
        return totals;
    }, { actual: 0, attempts: 0, needsReview: 0 });
}

export function optionalPlanItemType(name: string) {
    const match = name.match(/^optionals?\b(?:\s+([ab])\b)?/i);
    if (!match) return null;
    if (!match[1]) return "optional";
    return match[1].toLowerCase() === "a" ? "optional a" : "optional b";
}

export function isCompulsoryPlanItem(name: string) {
    return /^compulsor(?:y|ies)\b/i.test(name);
}

export function consistencyFilterKey(item: PlanItemCount) {
    const name = item.name ?? "";
    if (isCompulsoryPlanItem(name)) return "compulsory";
    if (!optionalPlanItemType(name)) return null;
    return optionalDifficultyKey(item.difficulty);
}

export function optionalDifficultyKey(difficulty: number | null | undefined) {
    return difficulty == null ? "optional:unknown" : `optional:${difficulty.toFixed(2)}`;
}
