"use client";

import { addAthlete } from "@/frontend/api/athletes";
import { useState } from "react";
import AthleteEventsFields, { type ExternalPartnerOption, type PartnerOption } from "@/frontend/components/athletes/AthleteEventsFields";
import { eventValidation, type AthleteEvents } from "@/domain/athlete-events";
import AthleteLevelField from "@/frontend/components/athletes/AthleteLevelField";
import AthleteDetailsFields from "@/frontend/components/athletes/AthleteDetailsFields";
import { useRouter } from "next/navigation";

type AddAthleteFormProps = {
    coachId: string;
    triLevels: string[];
    triLevelsError?: string;
    partnerAthletes: PartnerOption[];
    partnersError?: string;
    externalPartnerAvailable: boolean;
    externalAthletes: ExternalPartnerOption[];
    externalPartnersError?: string;
};

export default function AddAthleteForm({
    coachId,
    triLevels,
    triLevelsError,
    partnerAthletes,
    partnersError,
    externalPartnerAvailable,
    externalAthletes,
    externalPartnersError,
}: AddAthleteFormProps) {
    const [name, setName] = useState("");
    const [level, setLevel] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [gender, setGender] = useState("");

    const [events, setEvents] = useState<AthleteEvents>({ dmtLevel: "", synLevel: "", partnerType: "none", partnerId: "", externalPartnerId: "", externalName: "", externalClub: "" });
    const [saving, setSaving] = useState(false);
    const router = useRouter();

    async function handleSave() {
        const eventError = eventValidation(events);
        if (eventError) { alert(eventError); return; }
        setSaving(true);
        try {
            const result = await addAthlete(coachId, { name, level, dateOfBirth, gender, events });
            setEvents(result.events);
            alert(result.warning ?? "Athlete added!");
            if (result.id === null) return;
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to add athlete.");
            return;
        } finally {
            setSaving(false);
        }

        router.push(`/coach/${coachId}/athletes`);
        router.refresh();
    }

    return (
        <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="space-y-5">

                <div>
                    <label className="mb-1 block text-black font-medium text-zinc-700">
                        Name
                    </label>

                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-black outline-none focus:ring-2 focus:ring-red-500"
                    />
                </div>

                <AthleteLevelField value={level} onChange={setLevel} levels={triLevels} error={triLevelsError} />

                <AthleteEventsFields value={events} onChange={setEvents} athletes={partnerAthletes} partnersError={partnersError} externalPartnerAvailable={externalPartnerAvailable} externalAthletes={externalAthletes} externalPartnersError={externalPartnersError} />

                <AthleteDetailsFields
                    dateOfBirth={dateOfBirth}
                    onDateOfBirthChange={setDateOfBirth}
                    gender={gender}
                    onGenderChange={setGender}
                />

                <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="rounded-lg bg-black px-4 py-2 text-black font-medium text-white hover:bg-zinc-800"
                >
                    Add Athlete
                </button>

            </div>
        </section>
    );
}