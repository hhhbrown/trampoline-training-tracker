import type { AthleteInput, EditAthleteInput } from "@/backend/validators/athletes";
import type { AthleteEvents } from "@/domain/athlete-events";
import { requestJson } from "./http";

type ProfileResult = { id: number | null; events: AthleteEvents; warning: string | null };

export function addAthlete(coachId: string, input: AthleteInput) {
    return requestJson<ProfileResult>(`/api/coaches/${coachId}/athletes`, "POST", input);
}

export function updateAthlete(athleteId: number, input: EditAthleteInput) {
    return requestJson<ProfileResult>(`/api/athletes/${athleteId}`, "PUT", input);
}

export function deleteAthlete(athleteId: number) {
    return requestJson<{ id: number }>(`/api/athletes/${athleteId}`, "DELETE");
}
