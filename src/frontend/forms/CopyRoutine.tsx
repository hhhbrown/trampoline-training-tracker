"use client";

import { useState } from "react";
import type { RoutineCopy } from "@/domain/routine-copy";
import { loadRoutineCopies } from "@/frontend/api/routines";
import { Button } from "@/frontend/components/Button";

export type RoutineSource = { id: number; name: string; level: string | null };
type Props = {
    sources: RoutineSource[] | null;
    destinations: (routine: RoutineCopy) => string[];
    onCopy: (routine: RoutineCopy, index: number) => void;
};

export default function CopyRoutine({ sources, destinations, onCopy }: Props) {
    const [source, setSource] = useState("");
    const [choices, setChoices] = useState<RoutineCopy[]>([]);
    const [selected, setSelected] = useState(0);
    const [target, setTarget] = useState(0);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const routine = choices[selected];
    const targets = routine ? destinations(routine) : [];

    function defaultTarget(item: RoutineCopy) {
        return item.kind === "optional" ? Math.max(0, destinations(item).indexOf(item.label)) : 0;
    }

    async function selectAthlete(id: string) {
        setSource(id);
        setChoices([]);
        setSelected(0);
        setTarget(0);
        setMessage("");
        if (!id) return;
        setLoading(true);
        try {
            const copies = await loadRoutineCopies(id);
            setChoices(copies);
            if (copies.length) setTarget(defaultTarget(copies[0]));
            else setMessage("No saved routines available for this athlete.");
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Could not load routines.");
        } finally {
            setLoading(false);
        }
    }

    function copy() {
        const name = sources?.find(athlete => String(athlete.id) === source)?.name;
        if (!window.confirm(`Replace ${targets[target]} with ${name}’s ${routine.label}? This will replace any unsaved edits to that routine.`)) return;
        onCopy(routine, target);
        setMessage(`Copied to ${targets[target]}. Review the changes below, then click Save Routines.`);
    }

    const style = "mt-1 block min-h-11 w-full rounded-lg border border-zinc-300 bg-white px-2 text-base font-normal";
    return (
        <details className="rounded-xl border border-red-200 bg-white p-4 text-sm text-zinc-900">
            <summary className="cursor-pointer font-semibold text-red-800">Copy a routine from another athlete</summary>
            <div className="mt-3 grid items-end gap-3 font-semibold sm:grid-cols-2 lg:grid-cols-4">
                <label>Club athlete
                    <select className={style} value={source} disabled={loading || !sources?.length}
                        onChange={event => selectAthlete(event.target.value)}>
                        <option value="">Select athlete</option>
                        {sources?.map(({ id, name, level }) => (
                            <option key={id} value={id}>{name}{level && ` · ${level}`}</option>
                        ))}
                    </select>
                </label>
                <label>Routine
                    <select className={style} disabled={!routine} value={selected} onChange={event => {
                        setSelected(Number(event.target.value));
                        setTarget(defaultTarget(choices[Number(event.target.value)]));
                        setMessage("");
                    }}>
                        {!routine && <option value="0">Select routine</option>}
                        {choices.map((item, i) => <option key={i} value={i}>{item.label}</option>)}
                    </select>
                </label>
                <label>Copy into
                    <select className={style} disabled={!targets.length} value={target} onChange={event => {
                        setTarget(Number(event.target.value));
                        setMessage("");
                    }}>
                        {targets.map((name, i) => <option key={i} value={i}>{name}</option>)}
                    </select>
                </label>
                <Button disabled={!targets[target]} onClick={copy}>Copy Routine</Button>
            </div>
            <p role="status" className="mt-3">
                {!sources ? "Could not load the club roster." : !sources.length ? "No other athletes in the club."
                    : loading ? "Loading routines…" : routine && !targets.length ? "No compatible destination for this routine."
                    : message || "Only the selected routine will change. Coaching notes stay with each athlete."}
            </p>
        </details>
    );
}
