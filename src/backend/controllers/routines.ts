import { ApiError, coachEndpoint } from "@/backend/http";
import { getRoutineCopies, updateRoutines } from "@/backend/services/routines";
import { routineSchema } from "@/backend/validators/routines";

export const saveRoutines = coachEndpoint("athleteId", routineSchema, async (client, athleteId, input) => {
    const result = await updateRoutines(client, athleteId, input);
    if (result.conflict) throw new ApiError(409, result.conflict);
    return result;
});

export const copySource = coachEndpoint("athleteId", null, getRoutineCopies);
