import AthleteProgress from "@/frontend/components/progress/AthleteProgress";
import { getAthleteProgress } from "@/backend/services/progress";

type PageProps = {
    params: Promise<{
        coachId: string;
        athleteId: string;
    }>;
};

export default async function AthleteProgressPage({ params }: PageProps) {
    const { coachId, athleteId } = await params;
    const result = await getAthleteProgress(Number(athleteId), { role: "athlete", coachId: Number(coachId) });
    if (result.error !== null) {
        return <p className="p-8 text-red-600">Error: {result.error}</p>;
    }

    return <AthleteProgress
        report={result.data}
        backHref={`/athletes/${coachId}/${athleteId}`}
        backLabel="Back to Dashboard"
        viewLabel="Athlete Progress"
    />;
}
