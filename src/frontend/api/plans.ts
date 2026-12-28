import type { PlanInput } from "@/backend/validators/plans";
import type { PlanItem } from "@/domain/training/training";
import { requestJson } from "./http";

export function getPlanItems(athleteId: number) {
    return requestJson<Omit<PlanItem, "id">[]>(`/api/athletes/${athleteId}/plan`, "GET");
}

export function savePlan(athleteId: string, plan: PlanInput) {
    return requestJson<{ id: number }>(`/api/athletes/${athleteId}/plan`, "PUT", plan);
}
