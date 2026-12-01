"use client";

import type { OptionalPlanItem } from "@/lib/trampoline-optionals";
import { useRef, useState } from "react";
import { isCompulsoryPlanItem, optionalPlanItemType } from "@/lib/training-consistency";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

const MAX_ACTUAL_COUNT = 10;
const MAX_ATTEMPTS = 2_147_483_647;

type PlanItem = {
    id: number;
    name: string | null;
    target: number | null;
};

type OptionalRoutine = {
    planItemName: OptionalPlanItem;
    hasSkills: boolean;
    difficulty: number | null;
};

const bounceInputClass = "h-14 w-full max-w-64 rounded-xl border border-zinc-300 bg-white px-4 py-3 text-lg tabular-nums text-zinc-950 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-700";

export default function DailyPlanForm({
    coachId,
    athleteId,
    planItems,
    showHighestIndividualBounce,
    initialCheckedItems,
    initialActualAttempts,
    initialAttempts,
    initialComments,
    optionalRoutines,
}: {
    coachId: string;
    athleteId: string;
    planItems: PlanItem[];
    showHighestIndividualBounce: boolean;
    initialCheckedItems: number[];
    initialActualAttempts: Record<number, string>;
    initialAttempts: Record<number, string>;
    initialComments: string;
    optionalRoutines: OptionalRoutine[];
}) {
    const [checkedItems, setCheckedItems] = useState<number[]>(initialCheckedItems);
    const [comments, setComments] = useState(initialComments);
    const [tenBounceSeconds, setTenBounceSeconds] = useState("");
    const [highestIndividualBounce, setHighestIndividualBounce] = useState("");
    const [actualAttempts, setActualAttempts] = useState(initialActualAttempts);
    const [attempts, setAttempts] = useState(initialAttempts);
    const [submitting, setSubmitting] = useState(false);
    const pendingDraftSave = useRef(Promise.resolve());
    const router = useRouter();

    function saveDraft(write: () => PromiseLike<{ error: { message: string } | null }>) {
        pendingDraftSave.current = pendingDraftSave.current.then(async () => {
            const { error } = await write();
            if (error) throw error;
        }).catch((error: { message: string }) => {
            alert(`Could not save training draft: ${error.message}`);
        });
    }

    function toggleItem(id: number) {
        const supabase = createClient();

        const isCurrentlyChecked = checkedItems.includes(id);
        const newCompletedValue = !isCurrentlyChecked;

        setCheckedItems((current) =>
            isCurrentlyChecked
                ? current.filter((itemId) => itemId !== id)
                : [...current, id]
        );

        saveDraft(() => supabase
            .from("training_logs")
            .upsert(
                {
                    athlete_id: Number(athleteId),
                    plan_item_id: id,
                    completed: newCompletedValue,
                    comments,
                },
                {
                    onConflict: "athlete_id,plan_item_id",
                }
            ));
    }

    function changeActualAttempts(id: number, value: string) {
        setActualAttempts((current) => ({ ...current, [id]: value }));
        const actual = value === "" ? null : Number(value);
        if (actual !== null && (!Number.isInteger(actual) || actual < 0 || actual > MAX_ACTUAL_COUNT)) return;
        saveCount(id, { actual_attempts: actual });
    }

    function changeAttempts(id: number, value: string) {
        setAttempts((current) => ({ ...current, [id]: value }));
        const count = value === "" ? null : Number(value);
        if (count !== null && (!Number.isInteger(count) || count < 0 || count > MAX_ATTEMPTS)) return;
        saveCount(id, { attempts: count });
    }

    function saveCount(id: number, counts: { actual_attempts?: number | null; attempts?: number | null }) {
        const supabase = createClient();
        saveDraft(() => supabase
            .from("training_logs")
            .update(counts)
            .eq("athlete_id", Number(athleteId))
            .eq("plan_item_id", id));
    }

    async function handleSubmit() {
        setSubmitting(true);
        try {
            await pendingDraftSave.current;
            await submitTraining();
        } finally {
            setSubmitting(false);
        }
    }

    async function submitTraining() {
        const supabase = createClient();

        const checkedPlanItems = planItems.filter((item) =>
            checkedItems.includes(item.id)
        );

        const actualFor = (item: PlanItem) =>
            actualAttempts[item.id] ? Number(actualAttempts[item.id]) : (item.target ?? 1);
        const attemptsFor = (item: PlanItem) =>
            attempts[item.id] ? Number(attempts[item.id]) : (item.target ?? 1);
        if (checkedPlanItems.some((item) =>
            Number(actualAttempts[item.id]) > MAX_ACTUAL_COUNT
        )) {
            alert(`Enter at most ${MAX_ACTUAL_COUNT} Actual completions per item.`);
            return;
        }
        if (checkedPlanItems.some((item) => !Number.isSafeInteger(actualFor(item)) || actualFor(item) < 0)) {
            alert("Enter a whole-number Actual count of 0 or more. Blank uses Suggested.");
            return;
        }

        if (checkedPlanItems.some((item) =>
            !Number.isInteger(attemptsFor(item)) || attemptsFor(item) < 0 || attemptsFor(item) > MAX_ATTEMPTS
        )) {
            alert("Enter a whole-number Attempts count from 0 to 2,147,483,647.");
            return;
        }

        const completedCount = (planItemName: string) =>
            checkedPlanItems.filter((item) => {
                const name = item.name ?? "";

                if (planItemName === "compulsory") {
                    return isCompulsoryPlanItem(name);
                }

                return optionalPlanItemType(name) === planItemName;
            }).reduce((total, item) => total + actualFor(item), 0);

        const genericOptionalCount = completedCount("optional");
        const submittedOptionals = optionalRoutines.filter((routine) => routine.hasSkills || routine.difficulty != null);
        for (const routine of optionalRoutines) {
            if (!submittedOptionals.includes(routine) && completedCount(routine.planItemName) > 0) {
                submittedOptionals.push(routine);
            }
        }
        if (submittedOptionals.length === 0 && genericOptionalCount > 0) {
            submittedOptionals.push({ planItemName: "optional a", hasSkills: false, difficulty: null });
        }
        const tenBounceValue =
            tenBounceSeconds.trim() === "" ? null : Number(tenBounceSeconds);

        if (
            tenBounceValue != null &&
            (!Number.isFinite(tenBounceValue) || tenBounceValue <= 0)
        ) {
            alert("Enter a valid 10-bounce time greater than 0.");
            return;
        }

        const highestBounceValue = showHighestIndividualBounce && highestIndividualBounce.trim() !== ""
            ? Math.fround(Number(highestIndividualBounce))
            : null;

        if (highestBounceValue != null && (!Number.isFinite(highestBounceValue) || highestBounceValue <= 0)) {
            alert("Enter a valid highest individual bounce time greater than 0.");
            return;
        }

        if (highestBounceValue != null && tenBounceValue == null) {
            alert("Enter a 10-bounce time to save your highest individual bounce.");
            return;
        }

        const recordedAt = new Date().toISOString();
        const progressRows = [
            {
                athlete_id: Number(athleteId),
                recorded_at: recordedAt,
                routine_type: "compulsory",
                difficulty: null,
                completed_count: completedCount("compulsory"),
                plan_item_counts: checkedPlanItems.map((item) => {
                    const type = optionalPlanItemType(item.name ?? "");
                    const routine = type === "optional"
                        ? submittedOptionals[0]
                        : submittedOptionals.find((entry) => entry.planItemName === type);
                    return {
                        plan_item_id: item.id,
                        name: item.name,
                        suggested: item.target,
                        actual: actualFor(item),
                        attempts: attemptsFor(item),
                        difficulty: routine?.difficulty ?? null,
                    };
                }),
            },
            ...submittedOptionals.map((routine, index) => ({
                athlete_id: Number(athleteId),
                recorded_at: recordedAt,
                routine_type: "optional",
                difficulty: routine.difficulty,
                plan_item_counts: null,
                completed_count:
                    completedCount(routine.planItemName) +
                    (index === 0 ? genericOptionalCount : 0),
            })),
        ];

        const { error: progressError } = await supabase
            .from("routine_progress")
            .insert(progressRows);

        if (progressError) {
            alert(progressError.message);
            return;
        }

        if (tenBounceValue != null) {
            const { error: tenBounceError } = await supabase
                .from("ten_bounce_records")
                .insert({
                    athlete_id: Number(athleteId),
                    recorded_at: recordedAt,
                    difficulty: tenBounceValue,
                    ...(highestBounceValue != null ? { highest_indv_bounce: highestBounceValue } : {}),
                    notes: comments.trim() || null,
                });

            if (tenBounceError) {
                alert(tenBounceError.message);
                return;
            }
        }

        const { error } = await supabase
            .from("training_logs")
            .update({
                completed: false,
                actual_attempts: null,
                attempts: null,
                comments: "",
            })
            .eq("athlete_id", Number(athleteId));

        if (error) {
            alert(error.message);
            return;
        }

        setActualAttempts({});
        setAttempts({});
        setCheckedItems([]);
        setComments("");
        setTenBounceSeconds("");
        setHighestIndividualBounce("");

        alert("Training submitted!");
        router.push(`/athletes/${coachId}/${athleteId}/progress`);
    }

    const completedItems = planItems.filter((item) => checkedItems.includes(item.id)).length;

    return (
        <div className="space-y-6">
            <section aria-labelledby="turns-heading" className="overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-100 bg-red-50 px-5 py-5 sm:px-6">
                    <h2 id="turns-heading" className="text-2xl font-extrabold tracking-tight text-zinc-950">Turns</h2>
                    <span aria-live="polite" className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold tabular-nums text-red-800">
                        {completedItems} of {planItems.length} completed
                    </span>
                </div>
                {planItems.length > 0 && (
                    <p id="actual-attempts-help" className="px-5 pt-4 text-sm text-zinc-600 sm:px-6">
                        Blank Actual and Attempts use Suggested.
                    </p>
                )}
                {planItems.length > 0 ? (
                    <ul className="divide-y divide-zinc-100">
                        {planItems.map((item) => {
                            const checked = checkedItems.includes(item.id);
                            return (
                                <li key={item.id}>
                                    <div className={`flex flex-wrap items-center gap-3 px-5 py-4 transition sm:flex-nowrap sm:gap-4 sm:px-6 ${checked ? "bg-red-50/60" : "hover:bg-zinc-50"}`}>
                                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4">
                                            <input
                                                type="checkbox"
                                                disabled={submitting}
                                                checked={checked}
                                                onChange={() => toggleItem(item.id)}
                                                className="h-6 w-6 shrink-0 accent-red-700 focus-visible:ring-2 focus-visible:ring-red-700"
                                            />
                                            <span className="min-w-0 break-words text-lg font-semibold leading-7 text-zinc-950">{item.name || "Untitled turn"}</span>
                                        </label>
                                        <div className="grid w-full grid-cols-3 items-end gap-3 sm:ml-auto sm:w-64 sm:shrink-0">
                                            <div className="text-center">
                                                <span className="mb-1 block text-xs font-semibold text-zinc-600">Suggested</span>
                                                <span className="flex h-11 items-center justify-center rounded-xl bg-red-100 px-3 text-xl font-bold tabular-nums text-red-900">{item.target ?? "—"}</span>
                                            </div>
                                            <div>
                                                <label htmlFor={`actual-${item.id}`} className="mb-1 block text-center text-xs font-semibold text-zinc-600">Actual</label>
                                                <input
                                                    id={`actual-${item.id}`}
                                                    aria-label={`Actual count for ${item.name || "Untitled turn"}`}
                                                    aria-describedby="actual-attempts-help"
                                                    type="number"
                                                    min="0"
                                                    max={MAX_ACTUAL_COUNT}
                                                    step="1"
                                                    inputMode="numeric"
                                                    disabled={!checked || submitting}
                                                    placeholder={String(item.target ?? 1)}
                                                    value={actualAttempts[item.id] ?? String(item.target ?? 1)}
                                                    onChange={(event) => changeActualAttempts(item.id, event.target.value)}
                                                    className="h-11 w-full rounded-xl border border-zinc-300 bg-white px-2 text-center text-lg font-semibold tabular-nums text-zinc-950 placeholder:font-normal placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-700 disabled:bg-zinc-100 disabled:opacity-50"
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor={`attempts-${item.id}`} className="mb-1 block text-center text-xs font-semibold text-zinc-600">Attempts</label>
                                                <input
                                                    id={`attempts-${item.id}`}
                                                    aria-label={`Attempts for ${item.name || "Untitled turn"}`}
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    inputMode="numeric"
                                                    placeholder={String(item.target ?? 1)}
                                                    value={attempts[item.id] ?? String(item.target ?? 1)}
                                                    onChange={(event) => changeAttempts(item.id, event.target.value)}
                                                    disabled={!checked || submitting}
                                                    className="h-11 w-full rounded-xl border border-zinc-300 bg-white px-2 text-center text-lg font-semibold tabular-nums text-zinc-950 placeholder:font-normal placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-700 disabled:bg-zinc-100 disabled:opacity-50"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <p className="px-6 py-8 text-base text-zinc-600">No plan available.</p>
                )}
            </section>

            <section aria-labelledby="notes-heading" className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 id="notes-heading" className="text-2xl font-extrabold tracking-tight text-zinc-950">
                    <label htmlFor="training-comments">Training notes</label>
                </h2>
                <textarea
                    id="training-comments"
                    placeholder="Add a note about your session (optional)"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    rows={3}
                    className="mt-4 w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base leading-7 text-zinc-950 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-700"
                />
            </section>

            <section aria-labelledby="bounce-heading" className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center gap-3">
                    <h2 id="bounce-heading" className="text-2xl font-extrabold tracking-tight text-zinc-950">
                        <label htmlFor="ten-bounce-seconds">10-bounce time</label>
                    </h2>
                    <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-600">Optional</span>
                </div>
                <div className="mt-4 flex items-center gap-3">
                    <input
                        id="ten-bounce-seconds"
                        type="number"
                        min="0.001"
                        step="0.001"
                        inputMode="decimal"
                        placeholder="e.g. 16.420"
                        value={tenBounceSeconds}
                        onChange={(event) => setTenBounceSeconds(event.target.value)}
                        aria-describedby="bounce-units"
                        className={bounceInputClass}
                    />
                    <span id="bounce-units" className="text-base font-medium text-zinc-600">seconds</span>
                </div>
                {showHighestIndividualBounce && (
                    <div className="mt-5">
                        <label htmlFor="highest-individual-bounce" className="text-base font-semibold text-zinc-950">
                            Highest individual bounce
                        </label>
                        <div className="mt-2 flex items-center gap-3">
                            <input
                                id="highest-individual-bounce"
                                type="number"
                                step="any"
                                inputMode="decimal"
                                placeholder="e.g. 1.730"
                                value={highestIndividualBounce}
                                onChange={(event) => setHighestIndividualBounce(event.target.value)}
                                aria-describedby="highest-bounce-units highest-bounce-help"
                                className={bounceInputClass}
                            />
                            <span id="highest-bounce-units" className="text-base font-medium text-zinc-600">seconds</span>
                        </div>
                    </div>
                )}
            </section>

            <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-red-700 px-6 py-3 text-lg font-bold text-white transition hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-4"
            >
                Submit training
            </button>
        </div>
    );
}
