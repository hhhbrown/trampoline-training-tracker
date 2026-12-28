import { cache } from "react";
import {
    findSynchroRoutine,
    listCompetitionLevels,
    listDifficultyRules,
    listNationalTeamRules,
} from "@/backend/repositories/competition";
import { resolveSynchroPartner, type SynchroProfile } from "@/backend/services/synchro-partner";
import { canShowSynchroRoutine } from "@/domain/athlete-events";
import { matchCompetitionLevel } from "@/domain/competition/competition-age";
import { matchDDRequirement } from "@/domain/competition/competition-dd";
import { NATIONAL_TEAM_RULESET_YEAR, supportsNationalTeam } from "@/domain/competition/national-team";
import { synDDCheck } from "@/domain/synchro/syn-requirements";
import { sharedSynchroAthleteIds } from "@/domain/synchro/synchro-routines";
import { createClient } from "@/backend/supabase";

const getSynchroProfile = cache(async (athlete: SynchroProfile) => {
    const pairing = await resolveSynchroPartner(athlete);
    if (!canShowSynchroRoutine(athlete, pairing)) return null;
    return {
        synLevel: athlete.syn_level || pairing.partner?.syn_level || "",
        ids: sharedSynchroAthleteIds(athlete, pairing),
    };
});

const getSharedRoutine = cache(async (profile: NonNullable<Awaited<ReturnType<typeof getSynchroProfile>>>) => {
    return findSynchroRoutine(await createClient(), profile.ids);
});

export async function getSynchroRequirements(athlete: SynchroProfile & { gender: string | null }) {
    const profile = await getSynchroProfile(athlete);
    if (!profile) return null;

    const { synLevel } = profile;
    const client = await createClient();
    const [levels, routine] = await Promise.all([
        listCompetitionLevels(client, "TRS"),
        getSharedRoutine(profile),
    ]);
    const eligible = (levels.data ?? []).filter(entry => !/mixed/i.test(entry.name));
    const level = matchCompetitionLevel(eligible, synLevel, "TRS");
    const rules = await listDifficultyRules(client, level?.id == null ? [] : [level.id]);
    const rule = matchDDRequirement(rules.data ?? [], level?.id, athlete.gender);
    const dd = routine.data?.skills?.length ? routine.data.difficulty : null;
    const check = synDDCheck(dd, rule, level?.name ?? synLevel);
    return { synLevel, dd, check, rulesError: levels.error ?? rules.error, routineError: routine.error };
}

export async function getNationalTeamRequirements(athlete: SynchroProfile & { level: string | null }) {
    const profile = await getSynchroProfile(athlete);
    const showSyn = !!profile && supportsNationalTeam(profile.synLevel);
    if (!supportsNationalTeam(athlete.level) && !showSyn) return null;

    const client = await createClient();
    const [requirements, syn] = await Promise.all([
        listNationalTeamRules(client, NATIONAL_TEAM_RULESET_YEAR, ["TRI", "TRS"]),
        showSyn ? getSharedRoutine(profile) : null,
    ]);
    return { requirements, synLevel: profile?.synLevel ?? null, showSyn, synRoutine: syn?.data, synError: syn?.error };
}
