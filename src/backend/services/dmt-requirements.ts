import { cache } from "react";
import { loadDmtSets } from "@/backend/repositories/dmt-sets";
import { loadDmtDDLookup } from "@/backend/repositories/dmt-dd";
import {
    listCompetitionLevels,
    listDifficultyRules,
    listMobilityRules,
    listNationalsRules,
    listNationalTeamRules,
    listWagcRules,
} from "@/backend/repositories/competition";
import { matchCompetitionLevel } from "@/domain/competition/competition-age";
import { matchDDRequirement } from "@/domain/competition/competition-dd";
import { NATIONAL_TEAM_RULESET_YEAR } from "@/domain/competition/national-team";
import { WAGC_RULESET_YEAR } from "@/domain/competition/wagc";
import { createClient } from "@/backend/supabase";

type DmtAthlete = { id: number; dmt_level: string | null; gender: string | null };

// Each qualification section reads the same passes and lookup during a single render.
const loadProfile = cache(async (id: number, profileLevel: string | null) => {
    const client = await createClient();
    const [levels, sets, lookup] = await Promise.all([
        listCompetitionLevels(client, "DMT"),
        loadDmtSets(client, id, profileLevel),
        loadDmtDDLookup(client),
    ]);
    const level = matchCompetitionLevel(levels.data ?? [], profileLevel, "DMT");
    return { levels, level, sets, lookup };
});

export async function getDmtDifficulty(athlete: DmtAthlete) {
    const { levels, level, sets, lookup } = await loadProfile(athlete.id, athlete.dmt_level);
    const client = await createClient();
    const rules = await listDifficultyRules(client, level?.id == null ? [] : [level.id]);
    const rule = matchDDRequirement(rules.data ?? [], level?.id, athlete.gender);
    return { level, sets, lookup, rule, rulesError: levels.error ?? rules.error };
}

export async function getDmtMobility(athlete: DmtAthlete, year: number) {
    const profile = await loadProfile(athlete.id, athlete.dmt_level);
    const client = await createClient();
    const requirements = await listMobilityRules(client, year, profile.level?.id, "DMT");
    return { ...profile, requirements };
}

export async function getDmtNationals(athlete: DmtAthlete, year: number) {
    const client = await createClient();
    const [profile, requirements] = await Promise.all([
        loadProfile(athlete.id, athlete.dmt_level),
        listNationalsRules(client, year, "DMT"),
    ]);
    return { ...profile, requirements };
}

export async function getDmtNationalTeam(athlete: DmtAthlete) {
    const client = await createClient();
    const [profile, requirements] = await Promise.all([
        loadProfile(athlete.id, athlete.dmt_level),
        listNationalTeamRules(client, NATIONAL_TEAM_RULESET_YEAR, ["DMT"]),
    ]);
    return { ...profile, requirements };
}

export async function getDmtWagc(athlete: DmtAthlete) {
    const client = await createClient();
    const [profile, requirements] = await Promise.all([
        loadProfile(athlete.id, athlete.dmt_level),
        listWagcRules(client, WAGC_RULESET_YEAR, "DMT"),
    ]);
    return { ...profile, requirements };
}
