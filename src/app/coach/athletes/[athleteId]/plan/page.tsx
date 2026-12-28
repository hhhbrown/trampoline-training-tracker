import { getPlanEditor } from "@/backend/services/plans";
import EditPlanForm from "@/frontend/forms/EditPlanForm";

type PageProps = {
    params: Promise<{ athleteId: string }>;
};

export default async function CoachEditPlanPage({ params }: PageProps) {
    const { athleteId } = await params;
    const editor = await getPlanEditor(Number(athleteId));
    if (!editor) return <p className="p-8 text-red-600">No plan found.</p>;
    const { athlete, ...plan } = editor;

    return (
        <main className="min-h-screen bg-zinc-50 px-4 pb-10 pt-24 text-zinc-950 sm:px-6">
            <div className="mx-auto max-w-2xl">
                <p className="text-sm font-medium uppercase tracking-wide text-red-600">
                    Coach Edit
                </p>

                <h1 className="mt-2 text-3xl font-bold text-black">
                    {athlete.name}
                </h1>

                <div className="mt-3 inline-block rounded-full bg-black px-3 py-1 text-sm font-medium text-white">
                    {athlete.level}
                </div>

                <EditPlanForm
                    coachId={String(athlete.coach_id)}
                    athleteId={athleteId}
                    trampolineLevel={athlete.level}
                    {...plan}
                />
            </div>
        </main>
    );
}
