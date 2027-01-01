import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/backend/supabase";
import { prepareTraining, type TrainingInput } from "@/domain/training/training";
import { isTrainingPlanItemVisible } from "@/domain/training/training-consistency";
import { isTrampolineSenior, trampolineOptionals } from "@/domain/trampoline/trampoline-optionals";
import { ServiceError } from "../errors";
import { findPlan, planOwner, planRows } from "../repositories/plans";
import { findRoutines } from "../repositories/routines";
import * as training from "../repositories/training";
import type { DraftEdit, TrainingSubmission } from "../validators/training";
import { getDailyDrills } from "./schedule";

async function currentPlan(client: SupabaseClient, coachId: number, athleteId: number) {
    const [owner, plan] = await Promise.all([planOwner(client, athleteId), findPlan(client, athleteId)]);
    const athlete = owner.data;
    if (!athlete || athlete.coach_id !== coachId) {
        throw new ServiceError("missing", "Athlete not found in this group.");
    }
    if (plan.error) throw plan.error;
    const rows = plan.data ? await planRows(client, plan.data.id) : { data: [], error: null };
    if (rows.error) throw rows.error;
    return {
        athlete,
        showHighestIndividualBounce: isTrampolineSenior(athlete.level),
        planItems: rows.data.filter(item => isTrainingPlanItemVisible(item.name, athlete.level)),
    };
}

export async function getDailyPlan(coachId: number, athleteId: number) {
    const client = await createClient();
    const [plan, logs, drills] = await Promise.all([
        currentPlan(client, coachId, athleteId),
        training.readLogs(client, athleteId),
        getDailyDrills(client, coachId),
    ]);
    if (logs.error) throw logs.error;

    // Logs are newest first. Old rows for deleted or hidden turns are irrelevant.
    const latest = new Map<number, typeof logs.data[number]>();
    for (const log of logs.data) {
        if (!latest.has(log.plan_item_id)) latest.set(log.plan_item_id, log);
    }
    const initialCheckedItems: number[] = [];
    const initialActualAttempts: Record<number, string> = {};
    const initialAttempts: Record<number, string> = {};
    for (const { id } of plan.planItems) {
        const log = latest.get(id);
        if (log?.completed) initialCheckedItems.push(id);
        if (log?.actual_attempts != null) initialActualAttempts[id] = String(log.actual_attempts);
        if (log?.attempts != null) initialAttempts[id] = String(log.attempts);
    }
    return {
        ...plan,
        drills,
        initialCheckedItems,
        initialActualAttempts,
        initialAttempts,
        initialComments: logs.data[0]?.comments ?? "",
    };
}

function requireCurrentItems(items: TrainingInput["planItems"], ids: number[]) {
    const current = new Set(items.map(item => item.id));
    if (ids.some(id => !current.has(id))) {
        throw new ServiceError("conflict", "The plan has changed. Reload before saving.");
    }
}

export async function editDraft(client: SupabaseClient, coachId: number, athleteId: number, edit: DraftEdit) {
    const { planItems } = await currentPlan(client, coachId, athleteId);
    requireCurrentItems(planItems, [edit.itemId]);
    const { error } = await training.writeDraft(client, athleteId, edit);
    if (error) throw error;
}

export async function submitTraining(client: SupabaseClient, coachId: number, athleteId: number, input: TrainingSubmission) {
    const { athlete, planItems, showHighestIndividualBounce } = await currentPlan(client, coachId, athleteId);
    requireCurrentItems(planItems, input.checkedItems);

    // Skill values, difficulty and suggested counts always come from the current plan.
    const routines = await findRoutines(client, athleteId);
    if (routines.error) throw routines.error;
    const optionalRoutines = trampolineOptionals(athlete.level, routines.data).map(routine => ({
        planItemName: routine.planItemName,
        hasSkills: Boolean(routine.value?.trim()),
        difficulty: showHighestIndividualBounce || routine.value?.trim() ? routine.difficulty : null,
    }));
    await saveTraining(client, { ...input, athleteId, planItems, showHighestIndividualBounce, optionalRoutines });
}

export async function saveTraining(client: SupabaseClient, input: TrainingInput) {
    const prepared = prepareTraining(input, new Date().toISOString());
    if (prepared.error !== null) throw new ServiceError("invalid", prepared.error);

    const progress = await training.insertProgress(client, prepared.progressRows);
    if (progress.error) throw progress.error;

    // These are separate writes. A retry after this point could duplicate progress.
    if (prepared.bounce) {
        const bounce = await training.insertBounce(client, prepared.bounce);
        if (bounce.error) throw new ServiceError("conflict", "Progress saved, but bounce data failed. Check progress before retrying.");
    }
    const reset = await training.clearDraft(client, input.athleteId);
    if (reset.error) throw new ServiceError("conflict", "Progress saved, but the draft could not be cleared. Do not resubmit.");
}
