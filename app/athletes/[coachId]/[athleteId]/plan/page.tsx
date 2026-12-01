import { hasTrampolineCompulsory } from "@/lib/competition-compulsory";
import { isCompulsoryPlanItem } from "@/lib/training-consistency";
import { createClient } from "@/lib/supabase/server";
import DailyPlanForm from "./DailyPlanForm";
import BackLink from "@/components/BackLink";

type PageProps = {
    params: Promise<{
        coachId: string;
        athleteId: string;
    }>;
};

export default async function AthletePlanPage({ params }: PageProps) {
    const { coachId, athleteId } = await params;
    const supabase = await createClient();

    const { data: athlete, error: athleteError } = await supabase
        .from("athletes")
        .select("id, name, level")
        .eq("id", Number(athleteId))
        .single();

    if (athleteError) {
        return <p className="p-8 text-red-600">Error: {athleteError.message}</p>;
    }

    const { data: plan } = await supabase
        .from("plans")
        .select("id, week")
        .eq("athlete_id", Number(athleteId))
        .single();

    const { data: planItems } = plan
        ? await supabase
            .from("plan_items")
            .select("id, name, target")
            .eq("plan_id", plan.id)
            .order("sort_order")
            .order("id")
        : { data: [] };

    const { data: logs, error: logsError } = await supabase
        .from("training_logs")
        .select("plan_item_id, completed, actual_attempts, attempts, comments, created_at")
        .eq("athlete_id", Number(athleteId))
        .order("created_at", { ascending: false });

    if (logsError) {
        return <p className="p-8 text-red-600">Error: {logsError.message}</p>;
    }

    const { data: routines, error: routinesError } = await supabase
        .from("routines")
        .select("optional_a, optional_a_difficulty, optional_b, optional_b_difficulty")
        .eq("athlete_id", Number(athleteId))
        .maybeSingle();

    if (routinesError) {
        return <p className="p-8 text-red-600">Error: {routinesError.message}</p>;
    }

    const splitRoutine = (value: string | null | undefined) =>
        (value ?? "")
            .split("\n")
            .map((skill) => skill.trim())
            .filter(Boolean);

    const optionalRoutines = [
        {
            planItemName: "optional a" as const,
            skills: splitRoutine(routines?.optional_a),
            difficulty: routines?.optional_a_difficulty ?? null,
        },
        {
            planItemName: "optional b" as const,
            skills: splitRoutine(routines?.optional_b),
            difficulty: routines?.optional_b_difficulty ?? null,
        },
    ].filter((routine) => routine.skills.length > 0);

    const latestByItem = new Map<number, NonNullable<typeof logs>[number]>();

    logs?.forEach((log) => {
        if (!latestByItem.has(log.plan_item_id)) {
            latestByItem.set(log.plan_item_id, log);
        }
    });

    const initialCheckedItems = Array.from(latestByItem.values())
        .filter((log) => log.completed)
        .map((log) => log.plan_item_id);

    const initialActualAttempts = Object.fromEntries(
        Array.from(latestByItem.values()).flatMap((log) =>
            log.actual_attempts == null ? [] : [[log.plan_item_id, String(log.actual_attempts)]]
        )
    );

    const initialAttempts = Object.fromEntries(
        Array.from(latestByItem.values()).flatMap((log) =>
            log.attempts == null ? [] : [[log.plan_item_id, String(log.attempts)]]
        )
    );

    const initialComments = logs?.[0]?.comments ?? "";

    const showCompulsory = hasTrampolineCompulsory(athlete.level);

    return (
        <main className="min-h-screen bg-zinc-50 px-4 pb-10 pt-24 text-zinc-950 sm:px-6">
            <div className="mx-auto max-w-3xl">
                <BackLink href={`/athletes/${coachId}/${athleteId}`}>
                    Back to Dashboard
                </BackLink>

                <header className="mb-8">
                    <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                        Athlete Profile
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-black">
                        {athlete.name}
                    </h1>
                    <div className="mt-3 inline-block rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                        {athlete.level}
                    </div>
                </header>

                <section aria-label="Daily training plan">
                    <DailyPlanForm
                        coachId={coachId}
                        athleteId={athleteId}
                        showHighestIndividualBounce={!showCompulsory}
                        planItems={(planItems ?? []).filter((item) => showCompulsory || !isCompulsoryPlanItem(item.name ?? ""))}
                        initialCheckedItems={initialCheckedItems}
                        initialActualAttempts={initialActualAttempts}
                        initialAttempts={initialAttempts}
                        initialComments={initialComments}
                        optionalRoutines={optionalRoutines.map((routine) => ({
                            planItemName: routine.planItemName,
                            difficulty: routine.difficulty,
                        }))}
                    />
                </section>
            </div>
        </main>
    );
}
