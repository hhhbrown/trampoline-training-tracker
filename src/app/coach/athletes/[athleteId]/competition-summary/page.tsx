import CompetitionSummary from "@/frontend/components/competition/CompetitionSummary";

export default async function CompetitionSummaryPage({ params }: {
    params: Promise<{ athleteId: string }>;
}) {
    const { athleteId } = await params;
    return <CompetitionSummary athleteId={athleteId} />;
}
