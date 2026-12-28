import type { DraftEdit, TrainingSubmission } from "@/backend/validators/training";
import { requestJson } from "./http";

export function trainingApi(coachId: string, athleteId: string) {
    const url = `/api/coaches/${coachId}/athletes/${athleteId}/training`;
    return {
        editDraft: (edit: DraftEdit) => requestJson(url, "PATCH", edit),
        submit: (session: TrainingSubmission) => requestJson(url, "POST", session),
    };
}
