import { getCompetitionSummary } from "@/backend/services/competition";
import { competesInEvent } from "@/domain/athlete-events";
import DmtMobilityRequirements from "@/frontend/components/competition/DmtMobilityRequirements";
import MobilityRequirements from "@/frontend/components/competition/MobilityRequirements";
import DmtNationalTeamRequirements from "@/frontend/components/competition/DmtNationalTeamRequirements";
import NationalTeamRequirements from "@/frontend/components/competition/NationalTeamRequirements";
import DmtWagcRequirements from "@/frontend/components/competition/DmtWagcRequirements";
import DmtNationalsRequirements from "@/frontend/components/competition/DmtNationalsRequirements";
import DmtCompetitionRequirements from "@/frontend/components/competition/DmtCompetitionRequirements";
import SynchroRequirements from "@/frontend/components/competition/SynchroRequirements";
import AthleteEventSummary from "@/frontend/components/athletes/AthleteEventSummary";
import NationalsRequirements from "@/frontend/components/competition/NationalsRequirements";
import WagcRequirements from "@/frontend/components/competition/WagcRequirements";
import CompetitionRequirements from "@/frontend/components/competition/CompetitionRequirements";
import BackLink from "@/frontend/components/BackLink";
import { notFound } from "next/navigation";

export default async function CompetitionSummary({ athleteId, athleteCoachId }: {
    athleteId: string;
    athleteCoachId?: string;
}) {
    const summary = await getCompetitionSummary(
        Number(athleteId),
        athleteCoachId === undefined ? undefined : Number(athleteCoachId),
    );
    if (summary.status === "error") {
        return <p className="p-8 text-red-700">Unable to load this athlete’s competition summary. Please try again.</p>;
    }
    if (summary.status === "not-found") notFound();

    const {
        athlete, year, levels, difficulty, routines, optionalRoutines, wagc, nationals, mobility,
        showTraQualifications, showDmtQualifications,
    } = summary;
    const showQualifications = showTraQualifications || showDmtQualifications;
    const backHref = athleteCoachId === undefined
        ? `/coach/${athlete.coach_id}/athletes`
        : `/athletes/${athleteCoachId}/${athleteId}`;
    const routineError = routines.error ? "Saved routines could not be loaded." : undefined;
    const routineDifficultyError = routines.error ? "Saved routine DD could not be loaded." : undefined;

    return (
        <main className="min-h-screen bg-[#fffaf0] px-4 pb-10 pt-24 text-black sm:px-6" style={{ colorScheme: "light" }}>
            <BackLink href={backHref}>Back</BackLink>
            <div className="mx-auto max-w-4xl">
                <header className="mb-8 border-b-2 border-red-700 pb-6">
                    <p className="text-sm font-semibold text-black">Competition Summary</p>
                    <h1 className="mt-2 break-words text-3xl font-bold tracking-tight">{athlete.name}</h1>
                    <AthleteEventSummary athlete={athlete} />
                </header>
                <nav aria-label="Summary sections" className="mb-8 flex flex-wrap gap-3 text-sm font-semibold">
                    <a href="#general-requirements" className="rounded-lg bg-black px-4 py-2 text-white hover:bg-red-800">General requirements</a>
                    {showQualifications && <a href="#qualification-standards" className="rounded-lg border border-red-200 bg-white px-4 py-2 text-black hover:bg-red-100">Qualification standards</a>}
                </nav>
                <section id="general-requirements" aria-labelledby="general-heading" className="scroll-mt-6">
                    <h2 id="general-heading" className="mb-5 border-b-2 border-black pb-3 text-2xl font-bold text-black">General requirements</h2>
                    <div className="space-y-7">
                        <section aria-labelledby="general-tra-heading">
                            <h3 id="general-tra-heading" className="mb-3 text-xl font-bold text-black">TRA</h3>
                            <CompetitionRequirements
                                dateOfBirth={athlete.date_of_birth}
                                profileLevel={athlete.level}
                                levels={levels.data ?? []}
                                gender={athlete.gender}
                                year={year}
                                ddRequirements={difficulty.data ?? []}
                                routines={routines.data}
                                ddLookupError={difficulty.error ? "DD requirements could not be loaded. Check read access to level_dd_requirements." : undefined}
                                routinesError={routineDifficultyError}
                                lookupError={levels.error || !levels.data?.length ? "Competition age requirements could not be loaded. Check that competition_levels is populated and readable by the app." : undefined}
                            />
                            <SynchroRequirements athlete={athlete} />
                        </section>
                        {competesInEvent(athlete.dmt_level) && <section aria-labelledby="general-dmt-heading">
                            <h3 id="general-dmt-heading" className="mb-3 text-xl font-bold text-black">DMT</h3>
                            <DmtCompetitionRequirements athlete={athlete} />
                        </section>}
                    </div>
                </section>
                {showQualifications && <section id="qualification-standards" aria-labelledby="qualification-heading" className="mt-12 scroll-mt-6">
                    <h2 id="qualification-heading" className="mb-5 border-b-2 border-black pb-3 text-2xl font-bold text-black">Qualification standards</h2>
                    {showTraQualifications && <section aria-labelledby="qualification-tra-heading">
                        <h3 id="qualification-tra-heading" className="text-xl font-bold text-black">TRA</h3>
                        <MobilityRequirements
                            profileLevel={athlete.level}
                            dateOfBirth={athlete.date_of_birth}
                            gender={athlete.gender}
                            levels={levels.data ?? []}
                            year={year}
                            requirements={mobility.data ?? []}
                            routines={optionalRoutines}
                            error={levels.error ? "Competition levels could not be loaded." : mobility.error ? "Mobility requirements could not be loaded. Check read access to qualification_requirements." : undefined}
                            routinesError={routineError}
                        />
                        <NationalsRequirements
                            profileLevel={athlete.level}
                            gender={athlete.gender}
                            levels={levels.data ?? []}
                            year={year}
                            requirements={nationals.data ?? []}
                            routines={optionalRoutines}
                            error={levels.error ? "Competition levels could not be loaded." : nationals.error ? "Canadian Championships standards could not be loaded. Check read access to qualification_requirements." : undefined}
                            routinesError={routineDifficultyError}
                        />
                        <WagcRequirements
                            requirements={wagc.data ?? []}
                            dateOfBirth={athlete.date_of_birth}
                            gender={athlete.gender}
                            profileLevel={athlete.level}
                            routines={optionalRoutines}
                            error={wagc.error ? "WAGC requirements could not be loaded. Check read access to qualification_requirements." : undefined}
                            routinesError={routineDifficultyError}
                        />
                        <NationalTeamRequirements
                            athlete={athlete}
                            year={year}
                            routines={optionalRoutines}
                            routinesError={routineError}
                        />
                    </section>}
                    {showDmtQualifications && <section aria-labelledby="qualification-dmt-heading" className="mt-8">
                        <h3 id="qualification-dmt-heading" className="text-xl font-bold text-black">DMT</h3>
                        <DmtMobilityRequirements athlete={athlete} year={year} />
                        <DmtNationalsRequirements athlete={athlete} year={year} />
                        <DmtWagcRequirements athlete={athlete} />
                        <DmtNationalTeamRequirements athlete={athlete} year={year} />
                    </section>}
                </section>}
            </div>
        </main>
    );
}
