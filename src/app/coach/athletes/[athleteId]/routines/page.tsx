import { getRoutines } from "@/backend/services/routines";
import EditRoutinesForm from "@/frontend/forms/EditRoutinesForm";

type PageProps = {
    params: Promise<{ athleteId: string }>;
};

export default async function RoutinesPage({ params }: PageProps) {
    const { athleteId } = await params;
    const result = await getRoutines(Number(athleteId));
    if (result.error !== null) return <p className="p-8 text-red-600">{result.error}</p>;

    const { athlete, dmt, dmtDD, syn } = result;
    return (
        <main className="min-h-screen bg-[#fffaf0] px-4 pb-10 pt-24 text-black sm:px-6" style={{ colorScheme: "light" }}>
            <div className="mx-auto max-w-4xl">
                <EditRoutinesForm
                    coachId={String(athlete.coach_id)}
                    athleteId={athleteId}
                    athleteName={athlete.name}
                    sources={result.sources}
                    routines={result.routines}
                    trampolineLevel={athlete.level}
                    showCompulsory={result.showCompulsory}
                    dmtLevel={athlete.dmt_level}
                    dmtSets={dmt.drafts}
                    dmtError={dmt.error}
                    dmtDDLookup={dmtDD.entries}
                    dmtDDLookupError={dmtDD.error}
                    synEligible={result.showSyn}
                    synStorageAvailable={!syn.error}
                    synRoutine={syn.data}
                    synPartnerName={result.synPartnerName}
                    ddLookup={result.ddLookup}
                    ddLookupError={result.ddLookupError}
                />
            </div>
        </main>
    );
}
