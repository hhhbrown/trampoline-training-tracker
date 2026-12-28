import { athleteProfile } from "../repositories/athletes";
import { createClient } from "@/backend/supabase";
import { coachName, groupAthletes, listCoaches } from "../repositories/directory";

export async function getCoaches(order: "id" | "name") {
    const { data } = await listCoaches(await createClient(), order);
    return data;
}

export async function getRoster(coachId: number) {
    const client = await createClient();
    const [athletes, coach] = await Promise.all([
        groupAthletes(client, coachId),
        coachName(client, coachId),
    ]);
    return { athletes: athletes.data, coach: coach.data };
}

export async function getDashboardAthlete(coachId: number, athleteId: number) {
    const { data } = await athleteProfile(await createClient(), athleteId, coachId);
    return data;
}
