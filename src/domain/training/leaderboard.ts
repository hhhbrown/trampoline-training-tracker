import { trainingDateKey } from "@/domain/training/training-date";

export type Athlete = { id: number; name: string };
export type TrackedDifficulty = { athlete_id: number; difficulty: number };
export type CompletedOptional = {
    athlete_id: number;
    recorded_at: string;
    completed_count: number;
};

export type LeaderboardRow = {
    place: number;
    athlete_name: string;
    score: number;
};

export function rankTraining(month: string, athletes: Athlete[], difficulties: TrackedDifficulty[], progress: CompletedOptional[]) {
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
