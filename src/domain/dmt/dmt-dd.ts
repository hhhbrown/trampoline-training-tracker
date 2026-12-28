import { calculateDD, type DDLookupEntry } from "@/domain/trampoline/dd";
import type { DmtPassDraft } from "./dmt-sets";

export function calculateDmtDD(pass: DmtPassDraft, lookup: DDLookupEntry[]) {
    const result = calculateDD([pass.firstCode, pass.dismountCode].join("\n"), lookup);
    return { ...result, complete: Boolean(pass.firstCode.trim() && pass.dismountCode.trim()) };
}
