import { competesInEvent } from "@/domain/athlete-events";
import { canViewAthleteCompetitionSummary, competitionSeason, matchCompetitionLevel } from "@/domain/competition/competition-age";
import { supportsMobility } from "@/domain/competition/mobility";
import { trampolineOptionals } from "@/domain/trampoline/trampoline-optionals";
import { WAGC_RULESET_YEAR } from "@/domain/competition/wagc";
import { createClient } from "@/backend/supabase";
import {
    findCompetitionAthlete,
    findCompetitionRoutines,
    listCompetitionLevels,
    listDifficultyRules,
    listMobilityRules,
    listNationalsRules,
    listWagcRules,
} from "@/backend/repositories/competition";

export async function getCompetitionSummary(athleteId: number, coachId?: number) {
    const client = await createClient();
    const { data: athlete, error } = await findCompetitionAthlete(client, athleteId, coachId);
    if (error) return { status: "error" } as const;
    if (!athlete || (coachId !== undefined && !canViewAthleteCompetitionSummary(athlete.date_of_birth))) {
        return { status: "not-found" } as const;
    }

    const { endYear } = competitionSeason();
    const levels = await listCompetitionLevels(client, "TRI");
    const source = supportsMobility(athlete.level ?? "")
        ? matchCompetitionLevel(levels.data ?? [], athlete.level, "TRI")
        : undefined;
    const [difficulty, routines, wagc, nationals, mobility] = await Promise.all([
        listDifficultyRules(client, (levels.data ?? []).map(level => level.id)),
        findCompetitionRoutines(client, athleteId),
        listWagcRules(client, WAGC_RULESET_YEAR, "TRI"),
        listNationalsRules(client, endYear, "TRI"),
        listMobilityRules(client, endYear, source?.id, "TRI"),
    ]);

    const introductory = /^level\s+[1-3]$/i;
    return {
        status: "ok" as const,
        athlete,
        year: endYear,
        levels,
        difficulty,
        routines,
        optionalRoutines: trampolineOptionals(athlete.level, routines.data),
        wagc,
        nationals,
        mobility,
        showTraQualifications: !introductory.test(athlete.level?.trim() ?? ""),
        showDmtQualifications: competesInEvent(athlete.dmt_level) && !introductory.test(athlete.dmt_level?.trim() ?? ""),
    };
}
