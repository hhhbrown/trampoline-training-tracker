import { getDailyPlan } from "@/backend/services/training";
import { ServiceError } from "@/backend/errors";
import DailyPlanForm from "@/frontend/forms/DailyPlanForm";
import BackLink from "@/frontend/components/BackLink";

type PageProps = {
    params: Promise<{
        coachId: string;
        athleteId: string;
    }>;
};

export default async function AthletePlanPage({ params }: PageProps) {
    const { coachId, athleteId } = await params;
    const result = await getDailyPlan(Number(coachId), Number(athleteId)).catch(error => ({
        error: error instanceof ServiceError ? error.message : "Could not load the daily plan.",
    }));
    if ("error" in result) return <p className="p-8 text-red-600">{result.error}</p>;
    const { athlete, ...plan } = result;

    return (
        <main className="min-h-screen bg-zinc-50 px-4 pb-10 pt-24 text-zinc-950 sm:px-6">
            <div className="mx-auto max-w-3xl">
                <BackLink href={`/athletes/${coachId}/${athleteId}`}>
                    Back to Dashboard
                </BackLink>

                <header className="mb-8">
                    <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                        Athlete Profile
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-black">
                        {athlete.name}
                    </h1>
                    <div className="mt-3 inline-block rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                        {athlete.level}
                    </div>
                </header>

                <section aria-label="Daily training plan">
                    <DailyPlanForm coachId={coachId} athleteId={athleteId} {...plan} />
                </section>
            </div>
        </main>
    );
}
