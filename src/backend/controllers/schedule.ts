import { coachEndpoint } from "../http";
import { saveWeek } from "../services/schedule";
import { drillWeek, conditioningWeek } from "../validators/schedule";

export const updateDrills = coachEndpoint("coachId", drillWeek, (client, coachId, input) =>
    saveWeek(client, "daily_drills", coachId, input)
);

export const updateConditioning = coachEndpoint("coachId", conditioningWeek, (client, coachId, input) =>
    saveWeek(client, "conditioning_entries", coachId, input)
);
