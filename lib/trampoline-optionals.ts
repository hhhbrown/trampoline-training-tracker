export const optionalSlots = ["a", "b", "c", "d"] as const;

export type OptionalSlot = typeof optionalSlots[number];
export type OptionalPlanItem = `optional ${OptionalSlot}`;
export type TrampolineOptionalFields = Partial<
    Record<`optional_${OptionalSlot}`, string | null> &
    Record<`optional_${OptionalSlot}_difficulty`, number | null>
>;

export const trampolineOptionalColumns = "optional_a, optional_a_difficulty, optional_b, optional_b_difficulty, optional_c, optional_c_difficulty, optional_d, optional_d_difficulty";

export function isTrampolineSenior(level: string | null | undefined) {
    return level?.trim().toLowerCase() === "senior";
}

export function trampolineOptionals(level: string | null | undefined, routines: TrampolineOptionalFields | null | undefined) {
    return optionalSlots.slice(0, isTrampolineSenior(level) ? 4 : 2).map((slot) => ({
        slot,
        name: `Optional ${slot.toUpperCase()}`,
        planItemName: `optional ${slot}` as const,
        value: routines?.[`optional_${slot}`] ?? null,
        difficulty: routines?.[`optional_${slot}_difficulty`] ?? null,
    }));
}
