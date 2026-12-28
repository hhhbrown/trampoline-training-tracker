import CompetitionSummary from "@/frontend/components/competition/CompetitionSummary";

export default async function AthleteCompetitionSummaryPage({ params }: {
    params: Promise<{ coachId: string; athleteId: string }>;
}) {
    const { coachId, athleteId } = await params;
    return <CompetitionSummary athleteId={athleteId} athleteCoachId={coachId} />;
}
