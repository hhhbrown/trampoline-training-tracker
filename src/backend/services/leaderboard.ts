import { rankTraining } from "@/domain/training/leaderboard";
import { createClient } from "@supabase/supabase-js";
import { loadLeaderboard } from "@/backend/repositories/leaderboard";

export type { LeaderboardRow } from "@/domain/training/leaderboard";

export async function getLeaderboard(month: string) {
    // Always use the public read policies, even when a signed-in coach opens the board.
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { athletes, difficulties, progress } = await loadLeaderboard(supabase, month);
    return rankTraining(month, athletes, difficulties, progress);
}
