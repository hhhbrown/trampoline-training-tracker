import { getDmtMobility } from "@/backend/services/dmt-requirements";
import MobilityRequirements from "./MobilityRequirements";
import { supportsMobility } from "@/domain/competition/mobility";

export default async function DmtMobilityRequirements({ athlete, year }: {
    athlete: { id: number; dmt_level: string | null; gender: string | null; date_of_birth: string | null }; year: number;
}) {
    if (!supportsMobility(athlete.dmt_level ?? "")) return null;
    const { levels, requirements, sets, lookup } = await getDmtMobility(athlete, year);
    return <MobilityRequirements discipline="DMT" profileLevel={athlete.dmt_level} dateOfBirth={athlete.date_of_birth}
        gender={athlete.gender} levels={levels.data ?? []} year={year} requirements={requirements.data ?? []}
        routines={[]} dmtSets={sets.drafts} dmtDDLookup={lookup.entries}
        error={levels.error || requirements.error ? "DMT mobility requirements could not be loaded. Check database read permissions." : undefined}
        routinesError={sets.error ?? lookup.error ?? undefined} />;
}
