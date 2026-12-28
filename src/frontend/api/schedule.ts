import type { EditableDrill, EditableExercise } from "@/domain/training/daily-drills";
import { requestJson } from "./http";

type WeekResult<T> = { entries: T[]; deletedIds: number[]; incomplete: boolean };

export function saveDrills(coachId: number, entries: EditableDrill[], deletedIds: number[]) {
    return requestJson<WeekResult<EditableDrill>>(
        `/api/coaches/${coachId}/daily-drills`, "PUT", { entries, deletedIds }
    );
}

export function saveConditioning(coachId: number, entries: EditableExercise[], deletedIds: number[]) {
    return requestJson<WeekResult<EditableExercise>>(
        `/api/coaches/${coachId}/conditioning`, "PUT", { entries, deletedIds }
    );
}
