"use client";

import CopyRoutine, { type RoutineSource } from "./CopyRoutine";
import { copyPasses, type RoutineCopy } from "@/domain/routine-copy";
import { Button } from "@/frontend/components/Button";
import { trampolineOptionals, type OptionalSlot, type TrampolineOptionalFields } from "@/domain/trampoline/trampoline-optionals";
import DmtSetFields from "@/frontend/components/dmt/DmtSetFields";
import { MAX_DMT_SETS, emptyDmtSet, dmtValidation, type DmtSetDraft } from "@/domain/dmt/dmt-sets";
import { saveRoutines } from "@/frontend/api/routines";
import { competesInEvent } from "@/domain/athlete-events";
import { useState } from "react";
import { synchroDraft, synchroDifficulty, type SynchroRoutine } from "@/domain/synchro/synchro-routines";
import { calculateDD, type DDLookupEntry } from "@/domain/trampoline/dd";
import { useRouter } from "next/navigation";
import BackLink from "@/frontend/components/BackLink";

type EditRoutinesFormProps = {
    coachId: string;
    athleteId: string;
    athleteName: string;
    sources: RoutineSource[] | null;
    showCompulsory: boolean;
    trampolineLevel: string | null;
    dmtLevel: string | null;
    dmtSets: DmtSetDraft[];
    dmtError?: string | null;
    dmtDDLookup: DDLookupEntry[];
    dmtDDLookupError?: string | null;
    synEligible: boolean;
    synStorageAvailable: boolean;
    synRoutine: SynchroRoutine | null;
    synPartnerName?: string;
    ddLookup: DDLookupEntry[];
    ddLookupError?: string;
    routines: (TrampolineOptionalFields & {
        id: number;
        athlete_id: number;
        compulsory: string | null;
        custom_compulsory: string | null;
        skills: string | null;
        notes: string | null;
    }) | null;
};

export default function EditRoutinesForm({
    coachId,
    athleteId,
    athleteName,
    sources,
    showCompulsory,
    trampolineLevel,
    dmtLevel,
    dmtSets,
    dmtError,
    dmtDDLookup,
    dmtDDLookupError,
    synEligible,
    synStorageAvailable,
    synRoutine,
    synPartnerName,
    routines,
    ddLookup,
    ddLookupError,
}: EditRoutinesFormProps) {
    const router = useRouter();
    const compulsoryOptions = [
        "Level 1 Compulsory",
        "Level 2 Compulsory",
        "Level 3 Compulsory",
        "Level 4 Compulsory",
        "Level 5+"
    ];
    const [compulsory, setCompulsory] = useState(routines?.compulsory ?? "");
    const [customCompulsory, setCustomCompulsory] = useState(
        routines?.custom_compulsory ?? ""
    );
    const [optionalDrafts, setOptionalDrafts] = useState(() =>
        trampolineOptionals(trampolineLevel, routines).map((routine) => {
            const value = routine.value ?? "";
            const calculated = calculateDD(value, ddLookup).total;
            const manualDD = routine.difficulty != null && (ddLookupError || routine.difficulty !== calculated)
                ? String(routine.difficulty) : null;
            return { slot: routine.slot, name: routine.name, value, manualDD };
        })
    );
    const optionals = optionalDrafts.map((draft) => {
        const calculation = calculateDD(draft.value, ddLookup);
        const effectiveDD = draft.manualDD ?? (ddLookupError ? "" : calculation.total?.toFixed(2) ?? "");
        return { ...draft, calculation, effectiveDD };
    });

    function updateOptional(slot: OptionalSlot, changes: { value?: string; manualDD?: string | null }) {
        setOptionalDrafts((current) => current.map((draft) => draft.slot === slot ? { ...draft, ...changes } : draft));
    }

    const [syn, setSyn] = useState(() => synchroDraft(synRoutine, ddLookup, ddLookupError));
    const [saving, setSaving] = useState(false);
    const showSyn = synEligible && synStorageAvailable;
    const [dmtDrafts, setDmtDrafts] = useState(dmtSets.slice(0, MAX_DMT_SETS));
    const [skills, setSkills] = useState(routines?.skills ?? "");
    const [notes, setNotes] = useState(routines?.notes ?? "");

    function destinations(routine: RoutineCopy) {
        switch (routine.kind) {
            case "compulsory": return showCompulsory ? ["Compulsory"] : [];
            case "optional": return optionalDrafts.map(draft => draft.name);
            case "synchro": return showSyn ? [synPartnerName ? `Synchro (shared with ${synPartnerName})` : "Synchro"] : [];
            case "dmt":
                if (!competesInEvent(dmtLevel) || dmtError || dmtDrafts[0]?.passes.length !== routine.passes.length) return [];
                return dmtDrafts.map((set, i) => set.name || `Set ${i + 1}`);
        }
    }

    function copyRoutine(routine: RoutineCopy, index: number) {
        if (routine.kind === "compulsory") {
            setCompulsory(routine.level);
            setCustomCompulsory(routine.custom);
        } else if (routine.kind === "dmt") {
            setDmtDrafts(current => current.map((set, i) => i === index ? copyPasses(set, routine.passes) : set));
        } else {
            const { skills, difficulty } = routine;
            const manualDD = difficulty != null && (ddLookupError || difficulty !== calculateDD(skills, ddLookup).total)
                ? String(difficulty) : null;
            if (routine.kind === "optional") {
                updateOptional(optionalDrafts[index].slot, { value: skills, manualDD });
            } else {
                setSyn(current => ({ ...current, skills, manualDifficulty: manualDD }));
            }
        }
    }

    async function handleSave() {
        if (saving) return;
        const synDD = showSyn ? synchroDifficulty(syn, ddLookup, ddLookupError) : "";
        const difficulties = [synDD, ...optionals.map(routine => routine.effectiveDD)];
        if (difficulties.some(value => value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0))) {
            alert("Enter a valid DD of 0 or more.");
            return;
        }
        const missingDD = optionals.some(routine => routine.value.trim() && routine.effectiveDD === "") ||
            (showSyn && syn.skills.trim() && synDD === "");
        if (ddLookupError && missingDD) {
            alert("Automatic DD calculation is unavailable. Enter DD manually before saving.");
            return;
        }
        const sets = competesInEvent(dmtLevel) && !dmtError ? dmtDrafts : [];
        for (const draft of sets) {
            const validation = dmtValidation(draft);
            if (validation) {
                alert(`${draft.name || "DMT set"}: ${validation}`);
                return;
            }
        }

        setSaving(true);
        try {
            const result = await saveRoutines(athleteId, {
                compulsory,
                customCompulsory,
                optionals: optionalDrafts,
                skills,
                notes,
                synchro: showSyn ? syn : null,
                dmtSets: sets,
            });
            if (result.synchro) setSyn(result.synchro);
            if (result.dmtSets.length) setDmtDrafts(result.dmtSets);
            if (result.error) {
                alert(result.error);
                return;
            }

            alert("Routines saved!");
            router.push(`/coach/${coachId}/athletes`);
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to save routines.");
        } finally {
            setSaving(false);
        }
    }

    const fieldStyle = "w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-base leading-6 text-black placeholder:text-black/60 focus:outline-none focus:ring-2 focus:ring-red-700";

    return (
        <section>
            <BackLink href={`/coach/${coachId}/athletes`}>Back to athletes</BackLink>
            <header className="mb-6 mt-6 border-b-2 border-red-700 pb-5">
                <p className="text-sm font-semibold text-red-800">Edit Routines</p>
                <h1 className="mt-2 break-words text-3xl font-bold text-black">{athleteName}</h1>
            </header>
            <fieldset disabled={saving} className="min-w-0 disabled:opacity-70">

            <CopyRoutine sources={sources} destinations={destinations} onCopy={copyRoutine} />
            <div className="mt-6 space-y-7">
                <section aria-labelledby="trampoline-edit-heading">
                    <h2 id="trampoline-edit-heading" className="mb-3 text-xl font-bold text-black">Trampoline</h2>
                    {showCompulsory && (
                        <div className="overflow-hidden rounded-xl border border-red-200 bg-white shadow-sm">
                            <div className="border-b border-red-200 bg-red-50 px-4 py-3">
                                <label htmlFor="routine-compulsory" className="text-base font-bold text-black">Compulsory</label>
                            </div>
                            <div className="p-4">
                                <select id="routine-compulsory" value={compulsory} onChange={(e) => setCompulsory(e.target.value)} className={fieldStyle}>
                                    <option value="">Select Level</option>
                                    {compulsoryOptions.map((routine) => <option key={routine} value={routine}>{routine}</option>)}
                                </select>
                                {compulsory === "Level 5+" && (
                                    <div className="mt-4">
                                        <label htmlFor="routine-custom-compulsory" className="mb-2 block text-sm font-semibold text-black">Custom Compulsory</label>
                                        <textarea id="routine-custom-compulsory" value={customCompulsory} onChange={(e) => setCustomCompulsory(e.target.value)} placeholder="One skill per line" rows={10} className={fieldStyle} />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {optionals.map(({ slot, name, value, manualDD, calculation, effectiveDD }) => (
                            <RoutineEditor
                                key={slot}
                                id={`optional-${slot}`}
                                title={name}
                                value={value}
                                onChange={(value) => updateOptional(slot, { value })}
                                difficulty={effectiveDD}
                                onDifficultyChange={(value) => updateOptional(slot, { manualDD: value || null })}
                                calculation={calculation}
                                manual={manualDD !== null}
                                onUseCalculated={() => updateOptional(slot, { manualDD: null })}
                                calculationError={ddLookupError}
                                rows={Math.max(10, value.split("\n").length)}
                            />
                        ))}
                    </div>
                </section>

                {synEligible && (
                    <section aria-labelledby="syn-routine-heading">
                        <h2 id="syn-routine-heading" className="mb-3 text-xl font-bold text-black">Synchro</h2>
                        {synPartnerName && <p className="mb-3 text-sm font-medium text-black">Shared with {synPartnerName}. Changes apply to both profiles.</p>}
                        {synStorageAvailable ? <div className="space-y-4">
                            <RoutineEditor
                                id="syn-0"
                                title={syn.name || "Synchro Routine"}
                                value={syn.skills}
                                onChange={skills => setSyn({ ...syn, skills })}
                                difficulty={synchroDifficulty(syn, ddLookup, ddLookupError)}
                                onDifficultyChange={value => setSyn({ ...syn, manualDifficulty: value || null })}
                                calculation={calculateDD(syn.skills, ddLookup)}
                                manual={syn.manualDifficulty !== null}
                                onUseCalculated={() => setSyn({ ...syn, manualDifficulty: null })}
                                calculationError={ddLookupError}
                                rows={Math.max(10, syn.skills.split("\n").length)}
                            />
                        </div> : <p className="rounded-xl bg-red-50 p-4 text-sm text-red-900">Synchro routines could not be loaded. Check access to synchro_routines and reload.</p>}
                    </section>
                )}

                {competesInEvent(dmtLevel) && <div className="space-y-6">
                    <p className="text-sm font-semibold text-red-900">The first set is the competitive set printed on the training sheet.</p>
                    {dmtDrafts.map((draft, index) => <DmtSetFields key={index} idPrefix={`dmt-set-${index}`} level={dmtLevel} value={draft}
                        onChange={(value) => setDmtDrafts((current) => current.map((set, i) => i === index ? value : set))}
                        error={dmtError} ddLookup={dmtDDLookup} ddLookupError={dmtDDLookupError} />)}
                    {!dmtError && dmtDrafts.length < MAX_DMT_SETS && <Button onClick={() => setDmtDrafts((current) => {
                        if (current.length >= MAX_DMT_SETS) return current;
                        const highest = Math.max(current.length, ...current.map((set) => Number(/^Set (\d+)$/.exec(set.name ?? "")?.[1] ?? 0)));
                        return [...current, emptyDmtSet(dmtLevel, `Set ${highest + 1}`)];
                    })} variant="outline">+ Add DMT set</Button>}
                </div>}

                <section aria-labelledby="skills-edit-heading">
                    <h2 id="skills-edit-heading" className="mb-3 text-xl font-bold text-black">Skills & Notes</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <RoutineEditor id="skills" title="Skills" value={skills} onChange={setSkills} />
                        <RoutineEditor id="notes" title="Notes" value={notes} onChange={setNotes} placeholder="Coaching notes" />
                    </div>
                </section>
            </div>

            <Button onClick={handleSave} className="mt-6 w-full sm:w-auto">
                {saving ? "Saving…" : "Save Routines"}
            </Button>
            </fieldset>
        </section>
    );
}

function RoutineEditor({ id, title, value, onChange, difficulty, onDifficultyChange, calculation, manual, onUseCalculated, calculationError, rows = 6, placeholder = "One skill per line" }: {
    id: string;
    title: string;
    value: string;
    onChange: (value: string) => void;
    difficulty?: string;
    onDifficultyChange?: (value: string) => void;
    calculation?: ReturnType<typeof calculateDD>;
    manual?: boolean;
    onUseCalculated?: () => void;
    calculationError?: string;
    rows?: number;
    placeholder?: string;
}) {
    return (
        <div className="min-w-0 overflow-hidden rounded-xl border border-red-200 bg-white shadow-sm">
            <div className="border-b border-red-200 bg-red-50 px-4 py-3">
                <label htmlFor={`routine-${id}`} className="text-base font-bold text-black">{title}</label>
            </div>
            <div className="p-4">
                <textarea id={`routine-${id}`} value={value} onChange={(event) => onChange(event.target.value)} placeholder={calculation ? "One skill per line, or separate with commas" : placeholder} rows={rows} className="w-full resize-y rounded-lg border border-red-200 bg-white px-3 py-2 text-base leading-7 text-black placeholder:text-black/60 focus:outline-none focus:ring-2 focus:ring-red-700" />
                {calculation && (
                    <div aria-live="polite" className="mt-3 space-y-2 text-sm leading-6">
                        {calculationError ? <p role="alert" className="text-red-900">{calculationError}</p> : (
                            <>
                                <p className="font-semibold text-black">Calculated DD: {calculation.total?.toFixed(2) ?? "—"}{calculation.unmatched.length > 0 ? " (matched skills only)" : ""}</p>
                                {calculation.unmatched.map((skill) => <p key={skill} className="rounded-lg bg-red-50 px-3 py-2 text-red-900">Calculation done, please note no match was found in our database for skill {skill}.</p>)}
                            </>
                        )}
                        {calculation.repeated.map((skill) => <p key={skill} className="rounded-lg bg-red-50 px-3 py-2 text-red-900">Repeated skill: {skill}. DD includes every occurrence.</p>)}
                    </div>
                )}
                {onDifficultyChange && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3">
                        <label htmlFor={`routine-${id}-dd`} className="flex-1 text-sm font-semibold text-red-900">{calculation ? (manual ? "DD · Manual override" : "DD · Calculated") : "Degree of Difficulty"}</label>
                        <input id={`routine-${id}-dd`} type="number" min="0" step="0.01" value={difficulty ?? ""} onChange={(event) => onDifficultyChange(event.target.value)} placeholder="0.00" className="w-24 rounded-lg border border-red-200 bg-white px-2 py-2 text-center text-base font-bold tabular-nums text-red-900 focus:outline-none focus:ring-2 focus:ring-red-700" />
                    </div>
                )}
                {calculation && manual && !calculationError && (
                    <button type="button" onClick={onUseCalculated} className="mt-2 rounded text-sm font-semibold text-red-700 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700">Use calculated DD</button>
                )}
            </div>
        </div>
    );
}
