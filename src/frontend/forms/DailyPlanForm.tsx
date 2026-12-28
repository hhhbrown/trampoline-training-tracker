"use client";

import { MAX_ACTUAL_COUNT, MAX_ATTEMPTS, type PlanItem } from "@/domain/training/training";
import { trainingApi } from "@/frontend/api/training";
import type { DraftEdit } from "@/backend/validators/training";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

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
}: {
    coachId: string;
    athleteId: string;
    planItems: PlanItem[];
    showHighestIndividualBounce: boolean;
    initialCheckedItems: number[];
    initialActualAttempts: Record<number, string>;
    initialAttempts: Record<number, string>;
    initialComments: string;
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

    const api = trainingApi(coachId, athleteId);

    // Keep draft writes in order so a slow request cannot overwrite a later edit.
    function saveDraft(edit: DraftEdit) {
        pendingDraftSave.current = pendingDraftSave.current.then(async () => {
            await api.editDraft(edit);
        }).catch((error: Error) => {
            alert(`Could not save training draft: ${error.message}`);
        });
    }

    function toggleItem(id: number) {
        const completed = !checkedItems.includes(id);
        setCheckedItems(current => completed ? [...current, id] : current.filter(itemId => itemId !== id));
        saveDraft({ itemId: id, completed, comments });
    }

    function changeActualAttempts(id: number, value: string) {
        setActualAttempts((current) => ({ ...current, [id]: value }));
        const actual = value === "" ? null : Number(value);
        if (actual !== null && (!Number.isInteger(actual) || actual < 0 || actual > MAX_ACTUAL_COUNT)) return;
        saveDraft({ itemId: id, actual });
    }

    function changeAttempts(id: number, value: string) {
        setAttempts((current) => ({ ...current, [id]: value }));
        const count = value === "" ? null : Number(value);
        if (count !== null && (!Number.isInteger(count) || count < 0 || count > MAX_ATTEMPTS)) return;
        saveDraft({ itemId: id, attempts: count });
    }

    async function handleSubmit() {
        if (submitting) return;
        setSubmitting(true);
        try {
            await pendingDraftSave.current;
            await api.submit({
                checkedItems,
                actualAttempts,
                attempts,
                tenBounceSeconds,
                highestIndividualBounce,
                comments,
            });
        } catch (error) {
            alert(error instanceof Error ? error.message : "Could not save training.");
            return;
        } finally {
            setSubmitting(false);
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
