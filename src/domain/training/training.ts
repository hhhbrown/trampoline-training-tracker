import type { OptionalPlanItem } from "@/domain/trampoline/trampoline-optionals";
import { isCompulsoryPlanItem, optionalPlanItemType } from "./training-consistency";

export const MAX_ACTUAL_COUNT = 10;
export const MAX_ATTEMPTS = 2_147_483_647;

export type PlanItem = {
    id: number;
    name: string | null;
    target: number | null;
};

export type OptionalRoutine = {
    planItemName: OptionalPlanItem;
    hasSkills: boolean;
    difficulty: number | null;
};

export type TrainingInput = {
    athleteId: number;
    planItems: PlanItem[];
    checkedItems: number[];
    actualAttempts: Record<number, string>;
    attempts: Record<number, string>;
    optionalRoutines: OptionalRoutine[];
    tenBounceSeconds: string;
    showHighestIndividualBounce: boolean;
    highestIndividualBounce: string;
    comments: string;
};

function checkedCounts({ planItems, checkedItems, actualAttempts, attempts }: TrainingInput) {
    return planItems.filter(item => checkedItems.includes(item.id)).map(({ id, name, target }) => ({
        plan_item_id: id,
        name,
        suggested: target,
        actual: actualAttempts[id] ? Number(actualAttempts[id]) : (target ?? 1),
        attempts: attempts[id] ? Number(attempts[id]) : (target ?? 1),
    }));
}

type ItemCount = ReturnType<typeof checkedCounts>[number];

function validateCounts(items: ItemCount[], actualAttempts: TrainingInput["actualAttempts"]) {
    // The cap applies to manual entries. Blank fields use the coach's suggested count.
    if (items.some(item => Number(actualAttempts[item.plan_item_id]) > MAX_ACTUAL_COUNT)) {
        return `Enter at most ${MAX_ACTUAL_COUNT} Actual completions per item.`;
    }
    if (items.some(({ actual }) => !Number.isSafeInteger(actual) || actual < 0)) {
        return "Enter a whole-number Actual count of 0 or more. Blank uses Suggested.";
    }
    if (items.some(({ attempts }) => !Number.isInteger(attempts) || attempts < 0 || attempts > MAX_ATTEMPTS)) {
        return "Enter a whole-number Attempts count from 0 to 2,147,483,647.";
    }
    return null;
}

function prepareBounce({ tenBounceSeconds, showHighestIndividualBounce, highestIndividualBounce, comments }: TrainingInput) {
    const tenBounceValue =
        tenBounceSeconds.trim() === "" ? null : Number(tenBounceSeconds);

    if (
        tenBounceValue != null &&
        (!Number.isFinite(tenBounceValue) || tenBounceValue <= 0)
    ) {
        return { error: "Enter a valid 10-bounce time greater than 0." } as const;
    }

    const highestBounceValue = showHighestIndividualBounce && highestIndividualBounce.trim() !== ""
        ? Math.fround(Number(highestIndividualBounce))
        : null;

    if (highestBounceValue != null && (!Number.isFinite(highestBounceValue) || highestBounceValue <= 0)) {
        return { error: "Enter a valid highest individual bounce time greater than 0." } as const;
    }

    if (highestBounceValue != null && tenBounceValue == null) {
        return { error: "Enter a 10-bounce time to save your highest individual bounce." } as const;
    }

    if (tenBounceValue == null) return { error: null, bounce: null };
    return {
        error: null,
        bounce: {
            difficulty: tenBounceValue,
            ...(highestBounceValue != null ? { highest_indv_bounce: highestBounceValue } : {}),
            notes: comments.trim() || null,
        },
    };
}

function progressFor(items: ItemCount[], routines: OptionalRoutine[]) {
    let compulsory = 0;
    const counts = new Map<string, number>();
    for (const { name, actual } of items) {
        if (isCompulsoryPlanItem(name ?? "")) compulsory += actual;
        const slot = optionalPlanItemType(name ?? "");
        if (slot) counts.set(slot, (counts.get(slot) ?? 0) + actual);
    }

    // Generic optional turns go to the first configured routine, before any empty slots.
    const generic = counts.get("optional") ?? 0;
    const submitted = routines.filter(routine => routine.hasSkills || routine.difficulty != null);
    for (const routine of routines) {
        if (!submitted.includes(routine) && (counts.get(routine.planItemName) ?? 0) > 0) {
            submitted.push(routine);
        }
    }
    if (!submitted.length && generic > 0) {
        submitted.push({ planItemName: "optional a", hasSkills: false, difficulty: null });
    }

    const planItemCounts = items.map(item => {
        const slot = optionalPlanItemType(item.name ?? "");
        const routine = slot === "optional" ? submitted[0] : submitted.find(r => r.planItemName === slot);
        return { ...item, difficulty: routine?.difficulty ?? null };
    });

    return [
        {
            routine_type: "compulsory",
            difficulty: null,
            completed_count: compulsory,
            plan_item_counts: planItemCounts,
        },
        ...submitted.map((routine, index) => ({
            routine_type: "optional",
            difficulty: routine.difficulty,
            plan_item_counts: null,
            completed_count: (counts.get(routine.planItemName) ?? 0) + (index === 0 ? generic : 0),
        })),
    ];
}

export function prepareTraining(input: TrainingInput, recordedAt: string) {
    const items = checkedCounts(input);
    const countError = validateCounts(items, input.actualAttempts);
    if (countError) return { error: countError };

    const { error, bounce } = prepareBounce(input);
    if (error !== null) return { error };

    const session = { athlete_id: input.athleteId, recorded_at: recordedAt };
    return {
        error: null,
        athleteId: input.athleteId,
        progressRows: progressFor(items, input.optionalRoutines).map(row => ({ ...session, ...row })),
        bounce: bounce && { ...session, ...bounce },
    };
}
