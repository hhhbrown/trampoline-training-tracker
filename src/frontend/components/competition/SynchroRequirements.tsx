import { getSynchroRequirements } from "@/backend/services/synchro-requirements";
import type { SynchroProfile } from "@/backend/services/synchro-partner";
import { synParticipationNote } from "@/domain/synchro/syn-requirements";

export default async function SynchroRequirements({ athlete }: {
    athlete: SynchroProfile & { gender: string | null };
}) {
    const report = await getSynchroRequirements(athlete);
    if (!report) return null;
    const { synLevel, dd, check, rulesError, routineError } = report;
    const error = /mixed/i.test(synLevel) ? "Mixed SYN is not supported in this application."
        : rulesError ? "SYN DD requirements could not be loaded."
        : routineError ? "The shared synchro routine could not be loaded." : null;
    const status = error ? "unknown" : check.status;
    const style = status === "met" ? "border-emerald-200 bg-emerald-50 text-emerald-900"
        : status === "penalty" ? "border-red-200 bg-red-50 text-red-900"
        : "border-amber-200 bg-amber-50 text-amber-900";

    return (
        <section aria-labelledby="syn-requirements-heading" className="mt-7 overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm">
            <h2 id="syn-requirements-heading" className="border-b border-red-100 bg-red-50 px-5 py-4 text-2xl font-extrabold tracking-tight text-black">SYN {synLevel}</h2>
            <div className="space-y-3 p-5">
                <div className={`flex items-start gap-3 rounded-xl border p-4 ${style}`}>
                    <span aria-hidden="true" className="text-xl font-bold">{status === "met" ? "✓" : status === "penalty" ? "✕" : "!"}</span>
                    <div>
                        <p><span className="text-lg font-bold">DD: {dd != null ? dd.toFixed(2) : "Not set"}</span>{check.range && !error && <> <span className="text-sm font-medium">({check.range})</span></>}</p>
                        <p className="mt-1 text-sm font-semibold">{error ?? check.message}</p>
                    </div>
                </div>
                {synParticipationNote(synLevel) && <p className="text-sm leading-6 text-black">Participation in gendered TRS at Level 5 or above means this pair cannot participate in Mixed TRS.</p>}
            </div>
        </section>
    );
}
