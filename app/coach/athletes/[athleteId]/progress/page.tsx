import AthleteProgress from "@/components/AthleteProgress";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
    params: Promise<{ athleteId: string }>;
};

export default async function CoachAthleteProgressPage({ params }: PageProps) {
    const { athleteId } = await params;
    const supabase = await createClient();

    const { data: athlete, error: athleteError } = await supabase
        .from("athletes")
        .select("id, name, level, coach_id")
        .eq("id", Number(athleteId))
        .single();

    if (athleteError) {
        return <p className="p-8 text-red-600">Error: {athleteError.message}</p>;
    }

    return <AthleteProgress
        supabase={supabase}
        athlete={athlete}
        showConsistency
        backHref={`/coach/${athlete.coach_id}/athletes`}
        backLabel="Back to Athletes"
        viewLabel="Coach View"
    />;
}
