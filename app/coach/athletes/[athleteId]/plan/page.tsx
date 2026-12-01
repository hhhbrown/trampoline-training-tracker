import { hasTrampolineCompulsory } from "@/lib/competition-compulsory";
import { createClient } from "@/lib/supabase/server";
import EditPlanForm from "./EditPlanForm";

type PageProps = {
    params: Promise<{ athleteId: string }>;
};

export default async function CoachEditPlanPage({ params }: PageProps) {
    const { athleteId } = await params;
    const supabase = await createClient();

    const { data: athlete } = await supabase
        .from("athletes")
        .select("id, name, level, coach_id")
        .eq("id", Number(athleteId))
        .single();

    const { data: plan } = await supabase
        .from("plans")
        .select("id")
        .eq("athlete_id", Number(athleteId))
        .single();

    if (!plan) {
        return <p className="p-8 text-red-600">No plan found.</p>;
    }

    const { data: planItems } = await supabase
        .from("plan_items")
        .select("id, name, target")
        .eq("plan_id", plan.id)
        .order("sort_order")
            .order("id");

    const { data: copyAthletes, error: copyAthletesError } = await supabase
        .from("athletes")
        .select("id, name")
        .eq("coach_id", athlete?.coach_id)
        .neq("id", Number(athleteId))
        .order("name");

    return (
        <main className="min-h-screen bg-zinc-50 px-4 pb-10 pt-24 text-zinc-950 sm:px-6">
            <div className="mx-auto max-w-2xl">
                <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                    Coach Edit
                </p>

                <h1 className="mt-2 text-3xl font-bold text-black">
                    {athlete?.name}
                </h1>

                <div className="mt-3 inline-block rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                    {athlete?.level}
                </div>

                <EditPlanForm
                    coachId={String(athlete?.coach_id)}
                    athleteId={athleteId}
                    planId={plan.id}
                    planItems={planItems ?? []}
                    showCompulsory={hasTrampolineCompulsory(athlete?.level)}
                    copyAthletes={copyAthletes ?? []}
                    copyAthletesError={copyAthletesError ? "Unable to load athletes for copying. Reload to try again." : undefined}
                />
            </div>
        </main>
    );
}
