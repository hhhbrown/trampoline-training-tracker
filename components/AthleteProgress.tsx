import BackLink from "@/components/BackLink";
import SeniorBounceChart from "@/components/SeniorBounceChart";
import RoutineProgressDashboard from "@/components/RoutineProgressDashboard";
import { hasTrampolineCompulsory } from "@/lib/competition-compulsory";
import type { createClient } from "@/lib/supabase/server";

export default async function AthleteProgress({
    supabase, athlete, showConsistency, backHref, backLabel, viewLabel,
}: {
    supabase: Awaited<ReturnType<typeof createClient>>;
    athlete: { id: number; name: string; level: string | null };
    showConsistency: boolean;
    backHref: string;
    backLabel: string;
    viewLabel: string;
}) {
    const progressTable = supabase.from("routine_progress");
    const progressQuery = showConsistency
        ? progressTable.select("id, recorded_at, routine_type, difficulty, completed_count, plan_item_counts")
        : progressTable.select("id, recorded_at, routine_type, difficulty, completed_count");
    const { data: progress, error: progressError } = await progressQuery
        .eq("athlete_id", athlete.id)
        .order("recorded_at", { ascending: false });

    if (progressError) {
        return <p className="p-8 text-red-600">Error: {progressError.message}</p>;
    }

    const isSenior = athlete.level?.trim().toLowerCase() === "senior";
    const [{ data: tenBounceRecords, error: tenBounceError }, seniorBounces] = await Promise.all([
        supabase.from("ten_bounce_records")
            .select("id, recorded_at, difficulty, notes")
            .eq("athlete_id", athlete.id)
            .order("recorded_at", { ascending: true }),
        isSenior
            ? supabase.from("ten_bounce_records")
                .select("id, recorded_at, difficulty, highest_indv_bounce")
                .eq("athlete_id", athlete.id)
                .order("recorded_at", { ascending: false })
                .order("id", { ascending: false })
                .limit(10)
            : null,
    ]);

    if (tenBounceError) {
        return <p className="p-8 text-red-600">Error: {tenBounceError.message}</p>;
    }

    const { data: routines, error: routinesError } = showConsistency
        ? await supabase.from("routines")
            .select("optional_a, optional_a_difficulty, optional_b_difficulty")
            .eq("athlete_id", athlete.id)
            .maybeSingle()
        : { data: null, error: null };

    if (routinesError) {
        return <p className="p-8 text-red-600">Error: {routinesError.message}</p>;
    }

    const optionalA = routines?.optional_a_difficulty ?? null;
    const optionalB = routines?.optional_b_difficulty ?? null;
    const profileDifficulty = {
        "optional a": optionalA,
        "optional b": optionalB,
        optional: routines?.optional_a?.trim() ? optionalA : optionalB ?? optionalA,
    };

    return (
        <main className="min-h-screen bg-gradient-to-b from-zinc-50 to-red-400 px-4 pb-10 pt-24">
            <div className="mx-auto max-w-7xl">
                <BackLink href={backHref}>
                    {backLabel}
                </BackLink>

                <div className="mb-8">
                    <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                        {viewLabel}
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-black">
                        {athlete.name}
                    </h1>
                    <div className="mt-3 inline-block rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                        {athlete.level}
                    </div>
                </div>

                <section>
                    <RoutineProgressDashboard
                        showCompulsory={hasTrampolineCompulsory(athlete.level)}
                        showConsistency={showConsistency}
                        profileDifficulty={showConsistency ? profileDifficulty : undefined}
                        progress={progress ?? []}
                        tenBounceRecords={tenBounceRecords ?? []}
                        bounceChart={seniorBounces && <SeniorBounceChart
                            records={seniorBounces.data?.slice().reverse() ?? []}
                            unavailable={!!seniorBounces.error}
                        />}
                    />
                </section>
            </div>
        </main>
    );
}
