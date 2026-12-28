import BackLink from "@/frontend/components/BackLink";
import SeniorBounceChart from "@/frontend/components/progress/SeniorBounceChart";
import RoutineProgressDashboard from "@/frontend/components/progress/RoutineProgressDashboard";
import type { ProgressReport } from "@/backend/services/progress";

export default function AthleteProgress({ report, backHref, backLabel, viewLabel }: {
    report: ProgressReport;
    backHref: string;
    backLabel: string;
    viewLabel: string;
}) {
    const { athlete, seniorBounces } = report;

    return (
        <main className="min-h-screen bg-gradient-to-b from-zinc-50 to-red-400 px-4 pb-10 pt-24">
            <div className="mx-auto max-w-7xl">
                <BackLink href={backHref}>
                    {backLabel}
                </BackLink>

                <div className="mb-8">
                    <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                        {viewLabel}
                    </p>
                    <h1 className="mt-2 text-3xl font-bold text-black">
                        {athlete.name}
                    </h1>
                    <div className="mt-3 inline-block rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                        {athlete.level}
                    </div>
                </div>

                <section>
                    <RoutineProgressDashboard
                        showCompulsory={report.showCompulsory}
                        showConsistency={report.showConsistency}
                        profileDifficulty={report.profileDifficulty}
                        progress={report.progress}
                        tenBounceRecords={report.tenBounceRecords}
                        bounceChart={seniorBounces && <SeniorBounceChart {...seniorBounces} />}
                    />
                </section>
            </div>
        </main>
    );
}
