import { isTrampolineSenior, type OptionalPlanItem } from "@/domain/trampoline/trampoline-optionals";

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

export function consistencyPercent({ actual, attempts }: Pick<PlanItemCount, "actual" | "attempts">) {
    return attempts > 0 ? Math.round(100 * actual / attempts) : null;
}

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
    const match = name.trim().match(/^optionals?\b(?:\s+([a-d])\b)?/i);
    if (!match) return null;
    if (!match[1]) return "optional";
    return `optional ${match[1].toLowerCase()}` as OptionalPlanItem;
}

export function isCompulsoryPlanItem(name: string) {
    return /^compulsor(?:y|ies)\b/i.test(name);
}

export function isTrainingPlanItemVisible(name: string | null, trampolineLevel: string | null) {
    const itemName = (name ?? "").trim();
    if (isTrampolineSenior(trampolineLevel)) return !isCompulsoryPlanItem(itemName);
    const optional = optionalPlanItemType(itemName);
    return optional !== "optional c" && optional !== "optional d";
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
