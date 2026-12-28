import BackLink from "@/frontend/components/BackLink";
import { getDrills } from "@/backend/services/schedule";
import DailyDrillsWeek from "@/frontend/forms/DailyDrillsWeek";

type PageProps = {
    params: Promise<{ coachId: string }>;
};

export default async function DailyDrillsPage({ params }: PageProps) {
    const { coachId } = await params;
    const { coach, entries } = await getDrills(Number(coachId));

    if (!coach) {
        return <p className="p-8 text-red-600">Unable to load this group.</p>;
    }

    return (
        <main className="min-h-screen bg-gradient-to-b from-zinc-50 to-red-400 px-4 pb-10 pt-24">
            <BackLink href={`/coach/${coachId}/athletes`}>
                Back
            </BackLink>

            <div className="mx-auto max-w-4xl">
                <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                    Daily Drills
                </p>
                <h1 className="mt-2 text-3xl font-bold text-black">
                    {coach.name}&apos;s Group
                </h1>

                {entries === null ? (
                    <p className="mt-8 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        Unable to load daily drills. Please reload and try again.
                    </p>
                ) : (
                    <DailyDrillsWeek
                        coachId={Number(coachId)}
                        initialEntries={entries}
                    />
                )}
            </div>
        </main>
    );
}
