import { createClient } from "@supabase/supabase-js";
import { trainingDateKey } from "./training-date";

type Athlete = { id: number; name: string };
type TrackedDifficulty = { athlete_id: number; difficulty: number };
type CompletedOptional = {
    athlete_id: number;
    recorded_at: string;
    completed_count: number;
};

export type LeaderboardRow = {
    place: number;
    athlete_name: string;
    score: number;
};

const pageSize = 500;

async function readAll<T>(readPage: (from: number, to: number) => PromiseLike<{
    data: T[] | null;
    error: { message: string } | null;
}>) {
    const rows: T[] = [];
    for (let offset = 0; ; offset += pageSize) {
        const { data, error } = await readPage(offset, offset + pageSize - 1);
        if (error) throw new Error(error.message);
        if (!data?.length) return rows;
        rows.push(...data);
        if (data.length < pageSize) return rows;
    }
}

export async function getLeaderboard(month: string) {
    // Always use the public read policies, even when a signed-in coach opens the board.
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const start = new Date(`${month}-01T00:00:00Z`);
    const end = new Date(start);
    // Vancouver midnight is later than UTC midnight. Fetch the extra UTC day
    // and use the shared training date conversion to enforce the exact cutoff.
    end.setUTCMonth(end.getUTCMonth() + 1, 2);

    const [athletes, difficulties, progress] = await Promise.all([
        readAll<Athlete>((from, to) => supabase.from("athletes")
            .select("id, name").order("id").range(from, to)),
        readAll<TrackedDifficulty>((from, to) => supabase.from("routine_progress")
            .select("athlete_id, difficulty")
            .eq("routine_type", "optional").gt("completed_count", 0).gt("difficulty", 0)
            .order("id").range(from, to)),
        readAll<CompletedOptional>((from, to) => supabase.from("routine_progress")
            .select("athlete_id, recorded_at, completed_count")
            .eq("routine_type", "optional").gt("completed_count", 0)
            .gte("recorded_at", start.toISOString()).lt("recorded_at", end.toISOString())
            .order("recorded_at").order("id").range(from, to)),
    ]);

    const tracked = new Map<number, number>();
    for (const { athlete_id, difficulty } of difficulties) {
        if (Number.isFinite(difficulty) && difficulty > (tracked.get(athlete_id) ?? 0)) {
            tracked.set(athlete_id, difficulty);
        }
    }

    const completed = new Map<number, number>();
    for (const { athlete_id, recorded_at, completed_count } of progress) {
        if (trainingDateKey(recorded_at).slice(0, 7) === month) {
            completed.set(athlete_id, (completed.get(athlete_id) ?? 0) + completed_count);
        }
    }

    return { tracked: rank(athletes, tracked), completed: rank(athletes, completed) };
}

function rank(athletes: Athlete[], scores: Map<number, number>): LeaderboardRow[] {
    const entries = athletes.flatMap(({ id, name }) => {
        const score = scores.get(id);
        if (score === undefined || !name?.trim()) return [];
        const parts = name.trim().split(/\s+/);
        const lastInitial = parts.length > 1 ? ` ${Array.from(parts[parts.length - 1])[0]}.` : "";
        return [{ athlete_name: parts[0] + lastInitial, score }];
    }).sort((a, b) => b.score - a.score || a.athlete_name.localeCompare(b.athlete_name, "en-CA"));

    let place = 0;
    return entries.map((entry, index) => {
        if (entry.score !== entries[index - 1]?.score) place = index + 1;
        return { ...entry, place };
    });
}
