import { coachEndpoint } from "@/backend/http";
import { getCopySource, savePlan } from "@/backend/services/plans";
import { planSchema } from "@/backend/validators/plans";

export const getPlan = coachEndpoint("athleteId", null, getCopySource);
export const updatePlan = coachEndpoint("athleteId", planSchema, savePlan);
