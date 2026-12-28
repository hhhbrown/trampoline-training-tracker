import { trampolineOptionals, type TrampolineOptionalFields } from "@/domain/trampoline/trampoline-optionals";
import { hasTrampolineCompulsory } from "@/domain/trampoline/competition-compulsory";
import { isTrainingPlanItemVisible } from "@/domain/training/training-consistency";
import { dmtPrintLines } from "@/domain/dmt/dmt-print";
import type { DDLookupEntry } from "@/domain/trampoline/dd";
import type { DmtSetDraft } from "@/domain/dmt/dmt-sets";
import { competesInEvent } from "@/domain/athlete-events";
import { compulsorySkills } from "@/domain/trampoline/compulsories";

type Athlete = {
    id: number;
    name: string;
    level: string | null;
    dmt_level: string | null;
};

type PlanItem = {
    id: number;
    name: string | null;
    target: number | null;
};

type Routines = (TrampolineOptionalFields & {
    compulsory: string | null;
    custom_compulsory: string | null;
    skills: string | null;
    notes: string | null;
}) | null;

export default function PrintablePlanSheet({
    athlete,
    planItems,
    routines,
    dmtSets,
    dmtError,
    dmtDDLookup,
    dmtDDLookupError,
}: {
    athlete: Athlete;
    planItems: PlanItem[];
    routines: Routines;
    dmtSets: DmtSetDraft[];
    dmtError?: string | null;
    dmtDDLookup: DDLookupEntry[];
    dmtDDLookupError?: string | null;
}) {
    const today = new Date().toLocaleDateString("en-CA");
    const showCompulsory = hasTrampolineCompulsory(athlete.level);
    const visibleItems = planItems.filter((item) => isTrainingPlanItemVisible(item.name, athlete.level));
    const rows = Array.from({ length: 15 }, (_, index) => visibleItems[index]);

    const compulsory =
        routines?.compulsory === "Level 5+"
            ? splitRoutine(routines.custom_compulsory)
            : compulsorySkills[routines?.compulsory ?? ""] ?? [];
    const optionals = trampolineOptionals(athlete.level, routines)
        .map((routine) => ({ ...routine, skills: splitRoutine(routine.value) }));
    const columns = 2 + Number(showCompulsory) + optionals.length;
    const dmtLines = dmtPrintLines(dmtSets, dmtDDLookup, dmtDDLookupError);

    return (
        <section className="mx-auto mb-4 w-[7.75in] min-h-[10in] bg-white p-2 text-black print:mb-0 print:break-after-page">
            <div className="mb-1 flex justify-center gap-20 text-xs">
                <span>Name: {athlete.name}</span>
                <span>Date: {today}</span>
            </div>

            <table className="w-full border-collapse border border-black text-xs">
                <thead>
                    <tr>
                        <th className="h-4 w-20 border border-black bg-zinc-200 p-1 text-left">
                            {athlete.level}
                        </th>
                        {showCompulsory && <th className="border border-black bg-yellow-300 p-1 text-left">
                            Compulsory
                        </th>}
                        {optionals.map(({ slot, name, difficulty }) => (
                            <th key={slot} className="border border-black bg-yellow-300 p-1 text-left">
                                {name}
                                <span className="block font-normal">DD: {difficulty ?? ""}</span>
                            </th>
                        ))}
                        <th className="border border-black bg-yellow-300 p-1"></th>
                    </tr>
                </thead>

                <tbody>
                    {Array.from({ length: 10 }).map((_, index) => (
                        <tr key={index}>
                            <td className="border border-black bg-zinc-100 p-1 text-center">
                                {index + 1}
                            </td>
                            {showCompulsory && <td className="border border-black p-1">
                                {compulsory[index] ?? ""}
                            </td>}
                            {optionals.map(({ slot, skills }) => (
                                <td key={slot} className="border border-black p-1">{skills[index] ?? ""}</td>
                            ))}
                            <td className="border border-black p-1"></td>
                        </tr>
                    ))}

                    {competesInEvent(athlete.dmt_level) ? <>
                    <tr>
                        <td
                            colSpan={3}
                            className="border border-black bg-yellow-300 p-1 text-center font-semibold"
                        >
                            DMT · {dmtSets[0]?.name || "Competitive set"}
                        </td>
                        <td
                            colSpan={columns - 3}
                            rowSpan={dmtLines.length + 1}
                            className="border border-black p-1 align-top"
                        >
                            <p className="font-semibold">Skills to work on:</p>
                            {routines?.skills && (
                                <p className="mt-1 whitespace-pre-line">
                                    {routines.skills}
                                </p>
                            )}
                        </td>
                    </tr>

                    {Array.from({ length: dmtLines.length }).map((_, index) => (
                        <tr key={`dmt-${index}`}>
                            <td className="border border-black bg-zinc-100 p-1 text-center">
                                {index + 1}
                            </td>
                            <td colSpan={2} className="h-5 whitespace-nowrap border border-black p-1 text-[10px] leading-tight">
                                {dmtError ? index === 0 ? "DMT set unavailable" : "" : dmtLines[index] ?? ""}
                            </td>
                        </tr>
                    ))}

                    </> : (
                        <tr><td colSpan={columns} className="border border-black p-2"><p className="font-semibold">Skills to work on:</p><p className="mt-1 whitespace-pre-line">{routines?.skills}</p></td></tr>
                    )}

                    <tr>
                        <td colSpan={columns} className="h-6 border border-black bg-red-700"></td>
                    </tr>

                    <tr>
                        <td className="border border-black p-1 text-center">Date</td>
                        <td className="border border-black p-1"></td>
                        <td className="border border-black p-1"></td>
                        <td className="border border-black p-1"></td>
                        <td className="border border-black p-1"></td>
                    </tr>

                    {rows.map((item, index) => (
                        <tr
                            key={index}
                            className={
                                index < 8
                                    ? "bg-red-100"
                                    : index < 12
                                        ? "bg-yellow-100"
                                        : "bg-zinc-200"
                            }
                        >
                            <td className="border border-black p-1 text-center">
                                {index + 1}
                            </td>
                            <td className="border border-black p-1">
                                {item?.name ?? ""}
                            </td>
                            <td className="border border-black p-1"></td>
                            <td className="border border-black p-1"></td>
                            <td className="border border-black p-1"></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

function splitRoutine(value: string | null | undefined) {
    return (value ?? "")
        .split("\n")
        .map((skill) => skill.trim())
        .filter(Boolean);
}
