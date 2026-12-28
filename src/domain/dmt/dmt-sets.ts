import { dmtRepetitionRule } from "./dmt-repetitions";

export const MAX_DMT_SETS = 2;

export type DmtPassDraft = {
    id: number | null;
    passNumber: number;
    firstPlacement: "mount" | "spotter";
    firstCode: string;
    dismountCode: string;
};
export type DmtSetDraft = { id: number | null; name?: string; passes: DmtPassDraft[] };
type SkillRecord = { position: number; placement: string; fig_code: string };
export type DmtSetRecord = { id: number; name?: string; dmt_passes: { id: number; pass_number: number | null; dmt_pass_skills: SkillRecord[] }[] };

export function dmtPassCount(level?: string | null) {
    return dmtRepetitionRule(level) === "zone" ? 4 : 2;
}

export function emptyDmtSet(level?: string | null, name = "Set 1"): DmtSetDraft {
    return { id: null, name, passes: Array.from({ length: dmtPassCount(level) }, (_, index) => index + 1).map((passNumber) => ({ id: null, passNumber, firstPlacement: "mount", firstCode: "", dismountCode: "" })) };
}

export function dmtSetDraft(record: DmtSetRecord | null, level?: string | null): DmtSetDraft {
    if (!record) return emptyDmtSet(level);
    if (record.dmt_passes.some((pass) => pass.pass_number == null || !Number.isInteger(pass.pass_number) || pass.pass_number < 1 || pass.pass_number > 4)) throw new Error("DMT set has passes without a supported pass number. Assign pass numbers 1–4 before editing.");
    return {
        id: record.id,
        name: record.name || "Set 1",
        passes: Array.from({ length: dmtPassCount(level) }, (_, index) => index + 1).map((passNumber) => {
            const candidates = record.dmt_passes.filter((pass) => pass.pass_number === passNumber);
            if (candidates.length > 1) throw new Error(`DMT set has more than one Pass ${passNumber}. Review the database entries.`);
            const pass = candidates[0];
            const first = pass?.dmt_pass_skills.find((skill) => skill.position === 1);
            const dismount = pass?.dmt_pass_skills.find((skill) => skill.position === 2);
            return { id: pass?.id ?? null, passNumber, firstPlacement: first?.placement === "spotter" ? "spotter" : "mount", firstCode: first?.fig_code ?? "", dismountCode: dismount?.fig_code ?? "" };
        }),
    };
}

export function dmtValidation(set: DmtSetDraft) {
    for (const pass of set.passes) {
        if (Boolean(pass.firstCode.trim()) !== Boolean(pass.dismountCode.trim())) return `DMT Pass ${pass.passNumber}: enter both the first skill and dismount, or leave both blank.`;
        if ([pass.firstCode, pass.dismountCode].some((code) => /[,\r\n]/.test(code))) return `DMT Pass ${pass.passNumber}: enter one FIG code in each field.`;
    }
    return null;
}

export function dmtSkillRows(pass: DmtPassDraft & { id: number }) {
    return [
        { pass_id: pass.id, position: 1, placement: pass.firstPlacement, fig_code: pass.firstCode.trim() },
        { pass_id: pass.id, position: 2, placement: "dismount", fig_code: pass.dismountCode.trim() },
    ];
}
