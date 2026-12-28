import { getDmtNationalTeam } from "@/backend/services/dmt-requirements";
import { TeamSection } from "./NationalTeamRequirements";
import { supportsNationalTeam } from "@/domain/competition/national-team";
import { dmtWagcRounds } from "@/domain/dmt/dmt-nationals";

export default async function DmtNationalTeamRequirements({ athlete, year }: {
    athlete: { id: number; dmt_level: string | null; gender: string | null; date_of_birth: string | null }; year: number;
}) {
    if (!supportsNationalTeam(athlete.dmt_level, "DMT")) return null;
    const { requirements, sets, lookup } = await getDmtNationalTeam(athlete);
    return <TeamSection discipline="DMT" profileLevel={athlete.dmt_level} athlete={athlete} year={year}
        requirements={requirements.data ?? []} routines={dmtWagcRounds(sets.drafts, lookup.entries)}
        error={requirements.error ? "DMT National Team standards could not be loaded. Check database read permissions." : sets.error ?? lookup.error ?? undefined} />;
}
