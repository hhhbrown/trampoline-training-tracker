import AthleteProgress from "@/components/AthleteProgress";
import { ageOnTrainingDate } from "@/lib/competition-age";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
    params: Promise<{
        coachId: string;
        athleteId: string;
    }>;
};

export default async function AthleteProgressPage({ params }: PageProps) {
    const { coachId, athleteId } = await params;
    const supabase = await createClient();

    const { data: athlete, error: athleteError } = await supabase
        .from("athletes")
        .select("id, name, level, date_of_birth")
        .eq("id", Number(athleteId))
        .single();

    if (athleteError) {
        return <p className="p-8 text-red-600">Error: {athleteError.message}</p>;
    }

    const age = ageOnTrainingDate(athlete.date_of_birth);
    const isSenior = athlete.level?.trim().toLowerCase() === "senior";
    const showConsistency = isSenior && age != null && age >= 18;

    return <AthleteProgress
        supabase={supabase}
        athlete={athlete}
        showConsistency={showConsistency}
        backHref={`/athletes/${coachId}/${athleteId}`}
        backLabel="Back to Dashboard"
        viewLabel="Athlete Progress"
    />;
}
