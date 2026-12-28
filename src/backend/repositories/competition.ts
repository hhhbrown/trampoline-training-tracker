import type { SupabaseClient } from "@supabase/supabase-js";
import { trampolineOptionalColumns } from "@/domain/trampoline/trampoline-optionals";

type LevelId = string | number;
type Discipline = "TRI" | "TRS" | "DMT";

export function findCompetitionAthlete(client: SupabaseClient, athleteId: number, coachId?: number) {
    const query = client.from("athletes")
        .select("*")
        .eq("id", athleteId);
    if (coachId !== undefined) query.eq("coach_id", coachId);
    return query.maybeSingle();
}

export function listCompetitionLevels(client: SupabaseClient, discipline: Discipline) {
    return client.from("competition_levels")
        .select("id, name, discipline, min_age, max_age")
        .eq("discipline", discipline);
}

export function listDifficultyRules(client: SupabaseClient, levelIds: LevelId[]) {
    if (!levelIds.length) return { data: [], error: null };
    return client.from("level_dd_requirements")
        .select("level_id, gender, min_dd, max_dd")
        .in("level_id", levelIds);
}

export function findCompetitionRoutines(client: SupabaseClient, athleteId: number) {
    return client.from("routines")
        .select(`compulsory, custom_compulsory, ${trampolineOptionalColumns}`)
        .eq("athlete_id", athleteId)
        .maybeSingle();
}

export function findSynchroRoutine(client: SupabaseClient, athleteIds: number[]) {
    return client.from("synchro_routines")
        .select("skills, difficulty")
        .in("athlete_id", athleteIds)
        .order("id")
        .limit(1)
        .maybeSingle();
}

const ruleFields = "id, qualification_type, source_level_id, target_level_id, gender, min_age, max_age, minimum_score, minimum_dd, score_basis, pathway_name, description, required_skill, ruleset_year";
const disciplineFields = `${ruleFields}, discipline` as const;

export function listMobilityRules(client: SupabaseClient, year: number, levelId: LevelId | undefined, discipline: "TRI" | "DMT") {
    if (levelId == null) return { data: [], error: null };
    const query = client.from("qualification_requirements")
        .select(disciplineFields)
        .eq("qualification_type", "mobility")
        .eq("source_level_id", levelId)
        .eq("ruleset_year", year);
    if (discipline === "DMT") query.eq("discipline", discipline);
    return query.order("id");
}

export function listNationalsRules(client: SupabaseClient, year: number, discipline: "TRI" | "DMT") {
    return client.from("qualification_requirements")
        .select(disciplineFields)
        .eq("qualification_type", "nationals")
        .eq("discipline", discipline)
        .eq("ruleset_year", year)
        .order("id");
}

export function listWagcRules(client: SupabaseClient, year: number, discipline: "TRI" | "DMT") {
    // The trampoline rules also support legacy records without a discipline column.
    const rules = client.from("qualification_requirements");
    const query = discipline === "DMT" ? rules.select(disciplineFields) : rules.select(ruleFields);
    if (discipline === "DMT") query.eq("discipline", discipline);
    return query.eq("qualification_type", "international")
        .eq("ruleset_year", year)
        .ilike("pathway_name", "%WAGC%")
        .order("id");
}

export function listNationalTeamRules(client: SupabaseClient, year: number, disciplines: Discipline[]) {
    return client.from("qualification_requirements")
        .select(disciplineFields)
        .eq("qualification_type", "international")
        .eq("ruleset_year", year)
        .in("discipline", disciplines)
        .ilike("pathway_name", "National Team%");
}
