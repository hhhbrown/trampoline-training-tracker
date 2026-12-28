import AthleteProgress from "@/frontend/components/progress/AthleteProgress";
import { getAthleteProgress } from "@/backend/services/progress";

type PageProps = {
    params: Promise<{ athleteId: string }>;
};

export default async function CoachAthleteProgressPage({ params }: PageProps) {
    const { athleteId } = await params;
    const result = await getAthleteProgress(Number(athleteId), { role: "coach" });
    if (result.error !== null) {
        return <p className="p-8 text-red-600">Error: {result.error}</p>;
    }

    return <AthleteProgress
        report={result.data}
        backHref={`/coach/${result.data.athlete.coachId}/athletes`}
        backLabel="Back to Athletes"
        viewLabel="Coach View"
    />;
}
