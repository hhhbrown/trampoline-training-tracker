import type { DmtPassDraft, DmtSetDraft } from "./dmt/dmt-sets";
import type { OptionalSlot } from "./trampoline/trampoline-optionals";

type PassSkills = Pick<DmtPassDraft, "firstPlacement" | "firstCode" | "dismountCode">;

export type RoutineCopy =
    | { kind: "compulsory"; label: string; level: string; custom: string }
    | { kind: "optional"; label: string; slot: OptionalSlot; skills: string; difficulty: number | null }
    | { kind: "synchro"; label: string; skills: string; difficulty: number | null }
    | { kind: "dmt"; label: string; passes: PassSkills[] };

export function copyPasses(target: DmtSetDraft, source: PassSkills[]): DmtSetDraft {
    if (target.passes.length !== source.length) throw new Error("DMT pass counts must match.");
    return {
        ...target,
        passes: target.passes.map((pass, index) => {
            const { firstPlacement, firstCode, dismountCode } = source[index];
            return { ...pass, firstPlacement, firstCode, dismountCode };
        }),
    };
}
