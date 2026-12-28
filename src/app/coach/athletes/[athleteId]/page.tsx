import BackLink from "@/frontend/components/BackLink";
import { getAthleteEditor } from "@/backend/services/athletes";
import EditAthleteForm from "@/frontend/forms/EditAthleteForm";

type PageProps = {
    params: Promise<{ athleteId: string }>;
};

export default async function CoachEditAthletePage({ params }: PageProps) {
    const { athleteId } = await params;
    const editor = await getAthleteEditor(Number(athleteId));
    if (!editor) return <p className="p-8 text-red-600">Unable to load this athlete.</p>;
    const { athlete } = editor;

    return (
        <main className="min-h-screen bg-[#fffaf0] px-4 py-10 text-black" style={{ colorScheme: "light" }}>
            <div className="mx-auto max-w-2xl">
                <BackLink href={`/coach/${athlete.coach_id}/athletes`}>Back to athletes</BackLink>
                <header className="mt-6 border-b-2 border-red-700 pb-5">
                    <p className="text-sm font-semibold text-red-800">Edit Athlete</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                        <h1 className="min-w-0 break-words text-3xl font-bold text-black">{athlete.name}</h1>
                        {athlete.level && <span className="rounded-md bg-black px-2 py-1 text-sm font-semibold text-white">{athlete.level}</span>}
                    </div>
                </header>

                <EditAthleteForm {...editor} />
            </div>
        </main>
    );
}