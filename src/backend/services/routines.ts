import type { RoutineCopy } from "@/domain/routine-copy";
import { ServiceError } from "../errors";
import { athleteProfile } from "../repositories/athletes";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadDmtDDLookup } from "@/backend/repositories/dmt-dd";
import { loadDmtSets, saveDmtSet } from "@/backend/repositories/dmt-sets";
import { findPlan, planRows } from "@/backend/repositories/plans";
import * as routines from "@/backend/repositories/routines";
import { resolveSynchroPartner } from "@/backend/repositories/synchro-partner";
import type { RoutineInput } from "@/backend/validators/routines";
import { canShowSynchroRoutine, competesInEvent } from "@/domain/athlete-events";
import { hasTrampolineCompulsory } from "@/domain/trampoline/competition-compulsory";
import { calculateDD, type DDLookupEntry } from "@/domain/trampoline/dd";
import { emptyDmtSet } from "@/domain/dmt/dmt-sets";
import { sharedSynchroAthleteIds, synchroPayload } from "@/domain/synchro/synchro-routines";
import { trampolineOptionals, type TrampolineOptionalFields } from "@/domain/trampoline/trampoline-optionals";
import { createClient } from "@/backend/supabase";

async function readDmt(client: SupabaseClient, athleteId: number, level: string | null) {
    return competesInEvent(level)
        ? loadDmtSets(client, athleteId, level)
        : { drafts: [emptyDmtSet()], error: null };
}

// Both views and the write path use the same current eligibility and ownership rules.
async function routineContext(client: SupabaseClient, athleteId: number, coachId?: number) {
    const { data: athlete, error } = await athleteProfile(client, athleteId, coachId);
    if (error) return { error: "Athlete could not be loaded." } as const;

    const [pairing, dmt] = await Promise.all([
        resolveSynchroPartner(client, athlete),
        readDmt(client, athleteId, athlete.dmt_level),
    ]);
    const showSyn = canShowSynchroRoutine(athlete, pairing);
    const owners = sharedSynchroAthleteIds(athlete, pairing);
    const syn = showSyn ? await routines.findSynchroRoutine(client, owners) : { data: null, error: null };

    return {
        error: null,
        athlete,
        dmt,
        showSyn,
        syn,
        synOwner: syn.data?.athlete_id ?? owners[0],
        synPartnerName: owners.length > 1 ? pairing.partner?.name : undefined,
        showCompulsory: hasTrampolineCompulsory(athlete.level),
    };
}

export async function getRoutines(athleteId: number, coachId?: number) {
    const client = await createClient();
    const context = await routineContext(client, athleteId, coachId);
    if (context.error !== null) return context;

    const [routine, dmtDD, lookup, sources] = await Promise.all([
        routines.findRoutines(client, athleteId),
        competesInEvent(context.athlete.dmt_level) ? loadDmtDDLookup(client) : { entries: [], error: null },
        coachId === undefined ? routines.readDDLookup(client) : null,
        coachId === undefined ? routines.listRoutineSources(client, athleteId) : null,
    ]);
    if (routine.error) return { error: "Routines could not be loaded." } as const;

    return {
        ...context,
        routines: routine.data,
        sources: sources?.data ?? null,
        dmtDD,
        ddLookup: lookup?.data ?? [],
        ddLookupError: lookup && !lookup.data?.length
            ? "Automatic DD calculation is unavailable. Enter DD manually or reload to try again."
            : undefined,
    };
}

async function printableItems(client: SupabaseClient, athleteId: number) {
    const { data: plan } = await findPlan(client, athleteId);
    if (!plan) return [];
    const { data } = await planRows(client, plan.id);
    return data ?? [];
}

export async function getPrintablePlans(coachId: number) {
    const client = await createClient();
    const { data: athletes, error } = await routines.findPrintableAthletes(client, coachId);
    if (error) return { error: "Athletes could not be loaded." } as const;

    const dmtDD = athletes.some(athlete => competesInEvent(athlete.dmt_level))
        ? await loadDmtDDLookup(client) : { entries: [], error: null };
    const sheets = await Promise.all(athletes.map(async athlete => {
        const [planItems, routine, dmt] = await Promise.all([
            printableItems(client, athlete.id),
            routines.findRoutines(client, athlete.id),
            readDmt(client, athlete.id, athlete.dmt_level),
        ]);
        return {
            athlete,
            planItems,
            routines: routine.data,
            dmtSets: dmt.drafts,
            dmtError: dmt.error,
            dmtDDLookup: dmtDD.entries,
            dmtDDLookupError: dmtDD.error,
        };
    }));
    return { error: null, sheets };
}

type RoutineContext = Extract<Awaited<ReturnType<typeof routineContext>>, { error: null }>;

function matchesCurrentProfile(input: RoutineInput, context: RoutineContext) {
    const { athlete, dmt, showSyn, syn } = context;
    const slots = trampolineOptionals(athlete.level, null);
    if (slots.length !== input.optionals.length || slots.some(({ slot }, i) => slot !== input.optionals[i].slot)) {
        return false;
    }
    if (input.synchro && (!showSyn || syn.error ||
        input.synchro.id !== (syn.data?.id ?? null) || input.synchro.athleteId !== (syn.data?.athlete_id ?? null))) {
        return false;
    }
    // Only allow pass IDs belonging to this athlete, set and pass number.
    return input.dmtSets.every((set, index) => {
        if (dmt.error || !competesInEvent(athlete.dmt_level)) return false;
        const current = dmt.drafts[index] ?? emptyDmtSet(athlete.dmt_level);
        return set.id === current.id && set.passes.length === current.passes.length &&
            set.passes.every((pass, i) => pass.passNumber === i + 1 && pass.id === current.passes[i].id);
    });
}

function trampolineChanges(input: RoutineInput, showCompulsory: boolean, lookup: DDLookupEntry[]) {
    const optionals: TrampolineOptionalFields = {};
    for (const { slot, value, manualDD } of input.optionals) {
        optionals[`optional_${slot}`] = value;
        optionals[`optional_${slot}_difficulty`] = manualDD === null ? calculateDD(value, lookup).total : Number(manualDD);
    }
    return {
        ...optionals,
        ...(showCompulsory && {
            compulsory: input.compulsory,
            custom_compulsory: input.compulsory === "Level 5+" ? input.customCompulsory.trim() || null : null,
        }),
        skills: input.skills,
        notes: input.notes,
    };
}

export async function updateRoutines(client: SupabaseClient, athleteId: number, input: RoutineInput) {
    const context = await routineContext(client, athleteId);
    if (context.error !== null || !matchesCurrentProfile(input, context)) {
        return { conflict: "The athlete or routines changed. Reload before saving." } as const;
    }

    const { data: lookup } = await routines.readDDLookup(client);
    let synchro = input.synchro;
    if (!lookup?.length && (input.optionals.some(o => o.value.trim() && o.manualDD === null) ||
        (synchro?.skills.trim() && synchro.manualDifficulty === null))) {
        return { conflict: "Automatic DD calculation is unavailable. Enter DD manually before saving." } as const;
    }

    // Return IDs from completed writes even if a later pass fails, so a retry can update them.
    const dmtSets = [...input.dmtSets];
    try {
        const changes = trampolineChanges(input, context.showCompulsory, lookup ?? []);
        await routines.writeRoutines(client, athleteId, changes);
        if (synchro && (synchro.id !== null || synchro.skills.trim() || synchro.notes.trim())) {
            const payload = synchroPayload(synchro, context.synOwner, lookup ?? []);
            const id = await routines.writeSynchroRoutine(client, synchro.id, payload);
            synchro = { ...synchro, id, athleteId: context.synOwner };
        }
        for (const [index, draft] of input.dmtSets.entries()) {
            await saveDmtSet(client, athleteId, draft, saved => { dmtSets[index] = saved; }, true);
        }
        return { error: null, synchro, dmtSets };
    } catch {
        return { error: "Some routine changes may have saved. Check the drafts and try again.", synchro, dmtSets };
    }
}

export async function getRoutineCopies(client: SupabaseClient, athleteId: number) {
    const context = await routineContext(client, athleteId);
    if (context.error !== null) throw new ServiceError("missing", context.error);
    const { data, error } = await routines.findRoutines(client, athleteId);
    if (error) throw error;
    const copies: RoutineCopy[] = [];
    if (context.showCompulsory && data?.compulsory) {
        const level = data.compulsory;
        const custom = level === "Level 5+" ? data.custom_compulsory ?? "" : "";
        if (level !== "Level 5+" || custom.trim()) {
            copies.push({ kind: "compulsory", label: level === "Level 5+" ? "Custom compulsory" : level, level, custom });
        }
    }
    for (const { slot, name, value, difficulty } of trampolineOptionals(context.athlete.level, data)) {
        if (value?.trim()) copies.push({ kind: "optional", label: name, slot, skills: value, difficulty });
    }
    const syn = context.syn.data;
    if (syn?.skills?.length) {
        copies.push({ kind: "synchro", label: "Synchro", skills: syn.skills.join("\n"), difficulty: syn.difficulty });
    }
    for (const set of context.dmt.drafts) {
        if (!set.passes.some(pass => pass.firstCode.trim())) continue;
        copies.push({
            kind: "dmt",
            label: `DMT · ${set.name} (${set.passes.length} passes)`,
            passes: set.passes.map(({ firstPlacement, firstCode, dismountCode }) => ({ firstPlacement, firstCode, dismountCode })),
        });
    }
    return copies;
}
