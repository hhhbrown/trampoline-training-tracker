import { coachEndpoint } from "@/backend/http";
import { removeAthlete, saveProfile } from "@/backend/services/athletes";
import { athleteSchema, editAthleteSchema } from "@/backend/validators/athletes";

export const createAthlete = coachEndpoint("coachId", athleteSchema, (client, coachId, input) =>
    saveProfile(client, { ...input, coachId })
);

export const updateAthlete = coachEndpoint("athleteId", editAthleteSchema, (client, athleteId, input) =>
    saveProfile(client, input, athleteId)
);

export const deleteAthlete = coachEndpoint("athleteId", null, removeAthlete);
