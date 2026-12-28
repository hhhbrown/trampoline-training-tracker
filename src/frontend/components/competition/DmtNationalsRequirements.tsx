import { getDmtNationals } from "@/backend/services/dmt-requirements";
import { supportsNationals } from "@/domain/competition/nationals";
import NationalsRequirements from "./NationalsRequirements";
import { competesInEvent } from "@/domain/athlete-events";
import { dmtNationalsRounds } from "@/domain/dmt/dmt-nationals";

export default async function DmtNationalsRequirements({ athlete, year }: {
    athlete: { id: number; dmt_level: string | null; gender: string | null }; year: number;
}) {
    if (!competesInEvent(athlete.dmt_level) || !supportsNationals(athlete.dmt_level)) return null;
    const { levels, requirements, sets, lookup } = await getDmtNationals(athlete, year);
    return <NationalsRequirements discipline="DMT" profileLevel={athlete.dmt_level} gender={athlete.gender}
        levels={levels.data ?? []} year={year} requirements={requirements.data ?? []}
        routines={dmtNationalsRounds(sets.drafts, lookup.entries)}
        error={levels.error || requirements.error ? "DMT Canadian Championships standards could not be loaded. Check database read permissions." : undefined}
        routinesError={sets.error ?? lookup.error ?? undefined} />;
}
