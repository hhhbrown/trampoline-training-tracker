"use client";

import { Button } from "@/frontend/components/Button";
import { useState } from "react";
import AthleteEventsFields, { type ExternalPartnerOption, type PartnerOption } from "@/frontend/components/athletes/AthleteEventsFields";
import { eventValidation, type AthleteEvents } from "@/domain/athlete-events";
import { deleteAthlete, updateAthlete } from "@/frontend/api/athletes";
import AthleteLevelField from "@/frontend/components/athletes/AthleteLevelField";
import AthleteDetailsFields from "@/frontend/components/athletes/AthleteDetailsFields";
import { useRouter } from "next/navigation";

type Athlete = {
    id: number;
    name: string;
    level: string | null;
    coach_id: number | null;
    date_of_birth: string | null;
    gender: string | null;
    dmt_level: string | null;
    syn_level: string | null;
    synchro_partner_id: number | null;
    external_synchro_partner_id: number | null;
};

type Coach = {
    id: number;
    name: string;
};

export default function EditAthleteForm({
    athlete,
    coaches,
    triLevels,
    triLevelsError,
    partnerAthletes,
    partnersError,
    externalPartnerAvailable,
    externalAthletes,
    externalPartnersError,
}: {
    athlete: Athlete;
    coaches: Coach[];
    triLevels: string[];
    triLevelsError?: string;
    partnerAthletes: PartnerOption[];
    partnersError?: string;
    externalPartnerAvailable: boolean;
    externalAthletes: ExternalPartnerOption[];
    externalPartnersError?: string;
}) {
    const [name, setName] = useState(athlete.name);
    const [level, setLevel] = useState(athlete.level ?? "");
    const [dateOfBirth, setDateOfBirth] = useState(athlete.date_of_birth ?? "");
    const [gender, setGender] = useState(athlete.gender ?? "");
    const [coachId, setCoachId] = useState(athlete.coach_id ?? "");

    const [events, setEvents] = useState<AthleteEvents>({
        dmtLevel: athlete.dmt_level ?? "",
        synLevel: athlete.syn_level ?? "",
        partnerType: athlete.synchro_partner_id ? "club" : athlete.external_synchro_partner_id ? "external" : "none",
        partnerId: athlete.synchro_partner_id?.toString() ?? "",
        externalPartnerId: athlete.external_synchro_partner_id?.toString() ?? "",
        externalName: "",
        externalClub: "",
    });
    const [saving, setSaving] = useState(false);
    const router = useRouter();

    async function handleDelete(athleteId: number) {
        const confirmed = confirm(
            "Delete this athlete and all associated data?"
        );

        if (!confirmed) return;

        setSaving(true);
        try {
            await deleteAthlete(athleteId);
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to delete athlete.");
            return;
        } finally {
            setSaving(false);
        }

        alert("Athlete deleted!");

        router.push(`/coach/${coachId}/athletes`);
        router.refresh();
    }

    async function handleSave() {
        const eventError = eventValidation(events, athlete.id);
        if (eventError) { alert(eventError); return; }
        setSaving(true);
        try {
            const result = await updateAthlete(athlete.id, {
                name, level, dateOfBirth, gender, events, coachId: Number(coachId),
            });
            setEvents(result.events);
            alert(result.warning ?? "Athlete saved!");
            if (result.id === null) return;
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to save athlete.");
            return;
        } finally {
            setSaving(false);
        }

        router.push(`/coach/${coachId}/athletes`);
    }

    return (
        <div className="mt-6 space-y-5">
            <section aria-labelledby="athlete-details-heading" className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
                <h2 id="athlete-details-heading" className="border-b border-red-200 bg-red-50 px-5 py-3 text-lg font-bold text-black">Athlete details</h2>
                <div className="space-y-5 p-5">
                    <div>
                        <label htmlFor="athlete-name" className="mb-1 block text-sm font-semibold text-black">Name</label>
                        <input
                            id="athlete-name"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-base text-black outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700"
                        />
                    </div>
                    <AthleteDetailsFields
                        dateOfBirth={dateOfBirth}
                        onDateOfBirthChange={setDateOfBirth}
                        gender={gender}
                        onGenderChange={setGender}
                    />
                    <div className="grid gap-5 sm:grid-cols-2">
                        <AthleteLevelField value={level} onChange={setLevel} levels={triLevels} error={triLevelsError} />
                        <div>
                            <label htmlFor="athlete-coach" className="mb-1 block text-sm font-semibold text-black">Coach</label>
                            <select
                                id="athlete-coach"
                                value={coachId}
                                onChange={(e) => setCoachId(e.target.value)}
                                className="w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-base text-black outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700"
                            >
                                <option value="">Select coach</option>
                                {coaches.map((coach) => <option key={coach.id} value={coach.id}>{coach.name}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            </section>

            <section aria-labelledby="athlete-events-heading" className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
                <h2 id="athlete-events-heading" className="border-b border-red-200 bg-red-50 px-5 py-3 text-lg font-bold text-black">DMT & Synchro</h2>
                <div className="p-5">
                    <AthleteEventsFields value={events} onChange={setEvents} athletes={partnerAthletes} athleteId={athlete.id} partnersError={partnersError} externalPartnerAvailable={externalPartnerAvailable} externalAthletes={externalAthletes} externalPartnersError={externalPartnersError} />
                </div>
            </section>

            <div className="flex justify-end">
                <Button
                    disabled={saving}
                    onClick={handleSave} className="w-full sm:w-auto">
                    Save Athlete
                </Button>
            </div>
            <div className="flex justify-end border-t border-red-200 pt-5">
                <Button
                    disabled={saving}
                    onClick={() => handleDelete(athlete.id)} variant="outline">
                    Delete Athlete
                </Button>
            </div>
        </div>
    );
}
