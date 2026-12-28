import BackLink from "@/frontend/components/BackLink";
import { getLeaderboard, type LeaderboardRow } from "@/backend/services/leaderboard";
import { dateLabel, trainingDateKey } from "@/domain/training/training-date";

export const metadata = { title: "Athlete Leaderboard | Shasta Trampoline Club" };

export default async function LeaderboardPage({
    searchParams,
}: {
    searchParams: Promise<{ month?: string | string[] }>;
}) {
    const { month } = await searchParams;
    const currentMonth = trainingDateKey(new Date()).slice(0, 7);
    const selectedMonth = typeof month === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month) && month <= currentMonth
        ? month
        : currentMonth;
    const monthStart = `${selectedMonth}-01`;
    const monthLabel = dateLabel(monthStart, { month: "long", year: "numeric" });

    const rankings = await getLeaderboard(selectedMonth).catch((error: unknown) => {
        console.error("Could not load leaderboard", error);
        return null;
    });

    return (
        <main className="min-h-screen bg-gradient-to-b from-white to-red-100 px-4 pb-12 pt-24 text-zinc-950">
            <BackLink href="/">Home</BackLink>
            <div className="mx-auto max-w-5xl">
                <header>
                    <p className="text-sm font-semibold uppercase tracking-wide text-red-700">Shasta Trampoline Club</p>
                    <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Athlete Leaderboard</h1>
                </header>

                <form action="/leaderboard" className="mt-6 flex flex-wrap items-end gap-3">
                    <label className="grid gap-1 text-sm font-semibold">
                        Training month
                        <input key={selectedMonth} type="month" name="month" defaultValue={selectedMonth} max={currentMonth}
                            required className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3" />
                    </label>
                    <button className="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800">
                        View month
                    </button>
                </form>

                {!rankings ? (
                    <p className="mt-6 rounded-xl border border-red-200 bg-white p-5 text-red-800">
                        The leaderboard is temporarily unavailable.
                    </p>
                ) : (
                    <div className="mt-6 grid items-start gap-5 md:grid-cols-2">
                        <Rankings title="Highest tracked DD" description="Best completed optional ever logged for each athlete."
                            rows={rankings.tracked} scoreLabel="DD" formatScore={(score) => score.toFixed(2)}
                            emptyMessage="No completed optionals with DD have been logged." />
                        <Rankings title="Optionals completed" description={`Total completed optionals for each athlete in ${monthLabel}.`}
                            rows={rankings.completed} scoreLabel="Completed" formatScore={(score) => score.toLocaleString("en-CA")}
                            emptyMessage="No completed optionals were logged this month." />
                    </div>
                )}
            </div>
        </main>
    );
}

function Rankings({ title, description, rows, scoreLabel, formatScore, emptyMessage }: {
    title: string;
    description: string;
    rows: LeaderboardRow[];
    scoreLabel: string;
    formatScore: (score: number) => string;
    emptyMessage: string;
}) {
    return (
        <section className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
            <div className="p-5">
                <h2 className="text-xl font-bold">{title}</h2>
                <p className="mt-1 text-sm text-zinc-600">{description}</p>
            </div>
            {rows.length ? (
                <table aria-label={title} className="w-full text-left text-sm">
                    <thead className="bg-red-50 text-red-900">
                        <tr>
                            <th scope="col" className="w-16 py-2 pl-5">Rank</th>
                            <th scope="col" className="px-3 py-2">Athlete</th>
                            <th scope="col" className="py-2 pr-5 text-right">{scoreLabel}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                        {rows.map((row, index) => (
                            <tr key={index}>
                                <td className="py-3 pl-5 tabular-nums">{row.place}</td>
                                <th scope="row" className="px-3 py-3 font-medium">{row.athlete_name}</th>
                                <td className="py-3 pr-5 text-right font-semibold tabular-nums">{formatScore(row.score)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : <p className="border-t border-red-100 p-5 text-sm text-zinc-600">{emptyMessage}</p>}
        </section>
    );
}
