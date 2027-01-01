import { ButtonLink } from "@/frontend/components/Button";
import { getRoster } from "@/backend/services/directory";
import BackLink from "@/frontend/components/BackLink";

type PageProps = {
    params: Promise<{
        coachId: string;
    }>;
};

export default async function CoachAthletesPage({ params }: PageProps) {
    const { coachId } = await params;
    const { athletes } = await getRoster(Number(coachId));

    if (!athletes) {
        return <p className="p-8 text-red-600">Unable to load athletes.</p>;
    }

    return (
        <main
            className="relative min-h-screen flex items-center justify-center px-4 bg-cover bg-center"
            style={{ backgroundImage: "url('/images/mountainbackground.jpg')" }}
        >
            <div className="absolute inset-0 bg-white/80" />

            <div className="relative z-10 w-full max-w-sm">

                <BackLink href="/athletes">
                    Back to Coaches
                </BackLink>

                <div className="text-center">
                    <h1 className="mb-6 text-2xl font-semibold text-black">
                        Select Athlete
                    </h1>

                    <div className="grid auto-rows-fr grid-cols-2 gap-3">
                        {athletes.map((athlete) => (
                            <ButtonLink
                                key={athlete.id}
                                href={`/athletes/${coachId}/${athlete.id}`} variant="dark">
                                {athlete.name}
                            </ButtonLink>
                        ))}
                    </div>

                    <div className="mt-6 grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                        <ButtonLink href="/leaderboard" variant="outline">Leaderboard</ButtonLink>
                        <ButtonLink href={`/athletes/${coachId}/conditioning`}>Conditioning</ButtonLink>
                        <ButtonLink href={`/athletes/${coachId}/daily-drills`}>Daily Drills</ButtonLink>
                    </div>
                </div>

            </div>
        </main>
    );
}
