import type { RoutineCopy } from "@/domain/routine-copy";
import type { RoutineInput } from "@/backend/validators/routines";
import { requestJson } from "./http";

type RoutineResult = Pick<RoutineInput, "synchro" | "dmtSets"> & { error: string | null };

export function saveRoutines(athleteId: string, input: RoutineInput) {
    return requestJson<RoutineResult>(`/api/athletes/${athleteId}/routines`, "PUT", input);
}

export function loadRoutineCopies(athleteId: string) {
    return requestJson<RoutineCopy[]>(`/api/athletes/${athleteId}/routines`, "GET");
}
