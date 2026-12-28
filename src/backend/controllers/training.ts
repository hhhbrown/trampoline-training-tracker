import { createClient } from "@/backend/supabase";
import { readBody, respond, routeId } from "../http";
import { editDraft, submitTraining } from "../services/training";
import { draftSchema, trainingSchema } from "../validators/training";

type Context = { params: Promise<{ coachId: string; athleteId: string }> };

export function patchDraft(request: Request, { params }: Context) {
    return respond(request, async () => {
        const { coachId, athleteId } = await params;
        const body = await readBody(request, draftSchema);
        await editDraft(await createClient("write"), routeId(coachId), routeId(athleteId), body);
        return { saved: true };
    });
}

export function postTraining(request: Request, { params }: Context) {
    return respond(request, async () => {
        const { coachId, athleteId } = await params;
        const body = await readBody(request, trainingSchema);
        await submitTraining(await createClient("write"), routeId(coachId), routeId(athleteId), body);
        return { saved: true };
    });
}
