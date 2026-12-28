import type { SupabaseClient } from "@supabase/supabase-js";
import type { Athlete, TrackedDifficulty, CompletedOptional } from "@/domain/training/leaderboard";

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

export async function loadLeaderboard(supabase: SupabaseClient, month: string) {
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

    return { athletes, difficulties, progress };
}
