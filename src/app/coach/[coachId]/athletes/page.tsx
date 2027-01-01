import { ButtonLink } from "@/frontend/components/Button";
import { getRoster } from "@/backend/services/directory";
import BackLink from "@/frontend/components/BackLink";

type PageProps = {
    params: Promise<{ coachId: string }>;
};

export default async function CoachAthletesPage({ params }: PageProps) {
    const { coachId } = await params;

    const { athletes, coach } = await getRoster(Number(coachId));

    return (
        <main className="min-h-screen bg-gradient-to-b from-white to-red-400 px-4 pb-10 pt-24">

            <BackLink
                href="/coach"
            >
                Back
            </BackLink>

            <div className="mx-auto max-w-2xl">
                <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                    Shasta Trampoline Club
                </p>

                <h1 className="mt-2 text-3xl font-bold text-black">
                    {coach?.name}&apos;s Group
                </h1>
                <div className="mt-5 mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <ButtonLink href="/leaderboard">
                        Leaderboard
                    </ButtonLink>
                    <ButtonLink href={`/coach/${coachId}/conditioning`}>
                        Conditioning
                    </ButtonLink>
                    <ButtonLink href={`/coach/${coachId}/daily-drills`}>
                        Daily Drills
                    </ButtonLink>
                    <ButtonLink href={`/coach/${coachId}/print-plans`} variant="dark">
                        Print Plans
                    </ButtonLink>
                </div>
                {!athletes && (
                    <p className="mt-4 text-red-600">
                        Unable to load athletes.
                    </p>
                )}

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                    {athletes?.map((athlete) => (
                        <div
                            key={athlete.id}
                            className="rounded-xl border border-red-200 bg-[#fffaf0] p-5 shadow-sm"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="break-words text-xl font-bold leading-tight text-black">{athlete.name}</h2>
                                    {athlete.level && <p className="mt-2 inline-block rounded-md bg-black px-2 py-1 text-sm font-semibold text-white">{athlete.level}</p>}
                                </div>
                                <ButtonLink href={`/coach/athletes/${athlete.id}`} variant="outline" className="shrink-0">
                                    Edit Athlete
                                </ButtonLink>
                            </div>

                            <div className="mt-6 space-y-2">
                                <ButtonLink href={`/coach/athletes/${athlete.id}/plan`} className="w-full">
                                    Edit Plan
                                </ButtonLink>

                                <ButtonLink href={`/coach/athletes/${athlete.id}/routines`} variant="outline" className="w-full">
                                    Edit Routines
                                </ButtonLink>

                                <ButtonLink href={`/coach/athletes/${athlete.id}/progress`} variant="outline" className="w-full">
                                    View Progress
                                </ButtonLink>
                                <ButtonLink href={`/coach/athletes/${athlete.id}/competition-summary`} variant="tinted" className="w-full">
                                    Competition Summary
                                </ButtonLink>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-10 flex justify-left">
                    <ButtonLink href={`/coach/${coachId}/athletes/new`}>
                        + Add Athlete
                    </ButtonLink>
                </div>
            </div>
        </main>
    );
}
