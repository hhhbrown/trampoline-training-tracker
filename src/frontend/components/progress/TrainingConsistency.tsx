"use client";

import { useState } from "react";
import { dateLabel, trainingDateKey } from "@/domain/training/training-date";
import { consistencyPercent, consistencyFilterKey, optionalDifficultyKey, summarizeConsistency, type ConsistencySession } from "@/domain/training/training-consistency";

const trainingTime = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    hour: "numeric",
    minute: "2-digit",
});

export default function TrainingConsistency({ sessions, today, profileDifficulties, showCompulsory }: {
    sessions: ConsistencySession[];
    today: string;
    showCompulsory: boolean;
    profileDifficulties: (number | null)[];
}) {
    const [selectedFilter, setFilter] = useState<string>();
    const [selectedId, setSelectedId] = useState<number>();
    const currentMonth = today.slice(0, 7);
    const previousDate = new Date(`${currentMonth}-01T00:00:00Z`);
    previousDate.setUTCMonth(previousDate.getUTCMonth() - 1);
    const previousMonth = previousDate.toISOString().slice(0, 7);
    const optionalFilters = [...new Set([
        ...profileDifficulties.filter((difficulty) => difficulty != null).map(optionalDifficultyKey),
        ...sessions.flatMap((session) =>
            (session.plan_item_counts ?? []).flatMap((item) => {
                const key = consistencyFilterKey(item);
                return key?.startsWith("optional:") ? [key] : [];
            })
        ),
    ])].sort((a, b) => a.localeCompare(b, "en-CA", { numeric: true }));
    const filter = selectedFilter ?? (showCompulsory ? "compulsory" : optionalFilters[0] ?? "");
    const matching = sessions.flatMap((session) => {
        const items = (session.plan_item_counts ?? []).filter((item) => consistencyFilterKey(item) === filter);
        const day = trainingDateKey(session.recorded_at);
        return items.length && day <= today
            ? [{ ...session, day, items, ...summarizeConsistency(items) }]
            : [];
    });
    const monthTotals = (month: string) => summarizeConsistency(
        matching.filter((session) => session.day.startsWith(month)).flatMap((session) => session.items)
    );
    const current = monthTotals(currentMonth);
    const previous = monthTotals(previousMonth);
    const currentPercent = consistencyPercent(current);
    const previousPercent = consistencyPercent(previous);
    const difference = currentPercent !== null && previousPercent !== null
        ? currentPercent - previousPercent
        : null;
    const recent = matching.slice(0, 10).reverse();
    const selected = recent.find((session) => session.id === selectedId) ?? recent.at(-1);

    return (
        <section aria-labelledby="consistency-heading" className="rounded-[28px] border border-red-900 bg-red-800 p-5 text-white shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h2 id="consistency-heading" className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Consistency</h2>
                    <p className="mt-1 text-sm text-red-100">Completions per attempt over the last 10 matching sessions</p>
                </div>
                <label className="grid gap-1 text-sm font-semibold text-white">
                    Show
                    <select value={filter} onChange={(event) => setFilter(event.target.value)} className="min-h-11 max-w-64 rounded-lg border border-zinc-300 bg-white px-3 text-zinc-950">
                        {showCompulsory && <option value="compulsory">Compulsory</option>}
                        {!showCompulsory && !optionalFilters.length && <option value="">No optionals available</option>}
                        {optionalFilters.map((key) => (
                            <option key={key} value={key}>
                                {key === "optional:unknown" ? "Optionals · DD unrecorded" : `Optionals · ${key.slice("optional:".length)} DD`}
                            </option>
                        ))}
                    </select>
                </label>
            </div>
            <div className="mt-5 rounded-2xl bg-red-950/45 p-4">
                <div className="grid grid-cols-2 gap-4">
                    {([{ month: currentMonth, totals: current, suffix: " so far" }, { month: previousMonth, totals: previous, suffix: "" }]).map(({ month, totals, suffix }) => (
                        <div key={month}>
                            <p className="text-sm font-semibold text-red-100">{dateLabel(`${month}-01`, { month: "long", year: "numeric" })}{suffix}</p>
                            <p className="mt-1 text-xl font-bold tabular-nums text-white sm:text-2xl">
                                {totals.attempts ? `${consistencyPercent(totals)}% · ${totals.actual}/${totals.attempts}` : "No usable attempts"}
                            </p>
                            {totals.needsReview > 0 && <p className="mt-1 text-sm text-red-100">Check attempts on {totals.needsReview} {totals.needsReview === 1 ? "item" : "items"}</p>}
                        </div>
                    ))}
                </div>
                {difference !== null && (
                    <p className="mt-3 text-sm font-semibold text-white">
                        {difference === 0 ? "Steady compared with last month" : `${difference > 0 ? "Up" : "Down"} ${Math.abs(difference)} percentage points from last month`}
                    </p>
                )}
            </div>

            {selected ? (
                <>
                    <div className="mt-5 overflow-x-auto pb-2 pt-3">
                        <div className="relative ml-12" style={{ minWidth: recent.length * 48 }}>
                            {[100, 75, 50, 25, 0].map((percent) => (
                                <div key={percent} aria-hidden="true" className="absolute w-full border-t border-white/25" style={{ top: (100 - percent) * 1.6 }}>
                                    <span className="absolute right-full mr-2 -translate-y-1/2 text-xs tabular-nums text-white">{percent}%</span>
                                </div>
                            ))}
                            <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full overflow-visible" viewBox={`0 0 ${recent.length} 100`} preserveAspectRatio="none">
                                {recent.slice(1).map((session, index) => {
                                    const prior = recent[index];
                                    if (!prior.attempts || !session.attempts) return null;
                                    return <line key={session.id} x1={index + 0.5} y1={100 - 100 * prior.actual / prior.attempts} x2={index + 1.5} y2={100 - 100 * session.actual / session.attempts} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />;
                                })}
                            </svg>
                            <div className="relative flex">
                                {recent.map((session) => {
                                    const label = dateLabel(session.day, { month: "short", day: "numeric" });
                                    const percent = session.attempts ? 100 * session.actual / session.attempts : null;
                                    const result = percent === null ? "Check attempts" : `${session.actual} of ${session.attempts} completed`;
                                    return (
                                        <button
                                            key={session.id}
                                            type="button"
                                            aria-pressed={selected.id === session.id}
                                            aria-label={`${label}, ${trainingTime.format(new Date(session.recorded_at))}, ${result}`}
                                            title={result}
                                            onClick={() => setSelectedId(session.id)}
                                            className="relative flex min-w-0 flex-1 flex-col items-center rounded-lg pb-1 pt-44 text-xs text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white aria-pressed:bg-white/10"
                                        >
                                            <span aria-hidden="true" className={`absolute grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full text-xs font-bold ${percent === null ? "bg-amber-100 text-amber-900" : "border-2 border-red-800 bg-white shadow-sm"}`} style={{ top: percent === null ? 160 : (100 - percent) * 1.6 }}>
                                                {percent === null ? "!" : ""}
                                            </span>
                                            <span className="whitespace-nowrap">{label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                    <p aria-live="polite" className="mt-2 text-sm text-white">
                        <strong>{dateLabel(selected.day, { month: "long", day: "numeric" })} at {trainingTime.format(new Date(selected.recorded_at))}</strong>
                        {selected.attempts > 0 && ` · ${selected.actual} of ${selected.attempts} completed · ${consistencyPercent(selected)}%`}
                        {selected.needsReview > 0 && ` · Check attempts on ${selected.needsReview} ${selected.needsReview === 1 ? "item" : "items"}`}
                    </p>
                </>
            ) : <p className="mt-4 text-sm text-red-100">No saved attempt counts for this selection yet.</p>}
        </section>
    );
}
