import { ageOnTrainingDate } from "@/domain/competition/competition-age";
import { hasTrampolineCompulsory } from "@/domain/trampoline/competition-compulsory";
import { isTrampolineSenior, trampolineOptionals, type TrampolineOptionalFields } from "@/domain/trampoline/trampoline-optionals";
import { createClient } from "@/backend/supabase";
import {
    findOptionalRoutines,
    findProgressAthlete,
    listBounceRecords,
    listRoutineProgress,
    recentSeniorBounces,
} from "@/backend/repositories/progress";

type Viewer = { role: "coach" } | { role: "athlete"; coachId: number };

function profileDifficulty(level: string | null, routines: TrampolineOptionalFields | null) {
    const optionals = trampolineOptionals(level, routines);
    const generic = isTrampolineSenior(level)
        ? optionals.find(routine => routine.value?.trim() || routine.difficulty != null)?.difficulty
        : routines?.optional_a?.trim()
            ? routines.optional_a_difficulty
            : routines?.optional_b_difficulty ?? routines?.optional_a_difficulty;
    return {
        ...Object.fromEntries(optionals.map(({ planItemName, difficulty }) => [planItemName, difficulty])),
        optional: generic ?? null,
    };
}

export async function getAthleteProgress(athleteId: number, viewer: Viewer) {
    const client = await createClient();
    const coachId = viewer.role === "athlete" ? viewer.coachId : undefined;
    const { data: athlete, error } = await findProgressAthlete(client, athleteId, coachId);
    if (error) return { error: "Unable to load this athlete." };

    const isSenior = isTrampolineSenior(athlete.level);
    const age = ageOnTrainingDate(athlete.date_of_birth);
    const showConsistency = viewer.role === "coach" || (isSenior && age !== null && age >= 18);
    const [progress, bounces, seniorBounces, routines] = await Promise.all([
        listRoutineProgress(client, athlete.id, showConsistency),
        listBounceRecords(client, athlete.id),
        isSenior ? recentSeniorBounces(client, athlete.id) : null,
        showConsistency ? findOptionalRoutines(client, athlete.id) : null,
    ]);

    const failure = progress.error ?? bounces.error ?? routines?.error;
    if (failure) return { error: "Unable to load training progress. Please try again." };

    return {
        error: null,
        data: {
            athlete: { name: athlete.name, level: athlete.level, coachId: athlete.coach_id },
            showCompulsory: hasTrampolineCompulsory(athlete.level),
            showConsistency,
            profileDifficulty: showConsistency ? profileDifficulty(athlete.level, routines?.data ?? null) : undefined,
            progress: progress.data ?? [],
            tenBounceRecords: bounces.data ?? [],
            seniorBounces: seniorBounces && {
                records: seniorBounces.data?.slice().reverse() ?? [],
                unavailable: !!seniorBounces.error,
            },
        },
    };
}

export type ProgressReport = NonNullable<Awaited<ReturnType<typeof getAthleteProgress>>["data"]>;
