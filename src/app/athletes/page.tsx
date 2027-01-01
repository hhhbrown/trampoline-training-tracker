import { ButtonLink } from "@/frontend/components/Button";
import { getCoaches } from "@/backend/services/directory";
import BackLink from "@/frontend/components/BackLink";

export default async function CoachSelectionPage() {
    const coaches = await getCoaches("name");
    if (!coaches) return <p className="p-8 text-red-600">Unable to load coaches.</p>;

    return (
        <main
            className="relative min-h-screen flex items-center justify-center px-4 bg-cover bg-center"
            style={{ backgroundImage: "url('/images/mountainbackground.jpg')" }}
        >
            <div className="absolute inset-0 bg-white/80" />

            <div className="relative z-10 w-full max-w-sm">

                <BackLink href="/">
                    Home
                </BackLink>

                <div className="text-center">
                    <h1 className="mb-6 text-2xl font-semibold text-black">
                        Select Coach
                    </h1>

                    <div className="grid auto-rows-fr grid-cols-2 gap-3">
                        {coaches.map((coach) => (
                            <ButtonLink
                                key={coach.id}
                                href={`/athletes/${coach.id}`} variant="dark">
                                {coach.name}
                            </ButtonLink>
                        ))}
                    </div>
                    <ButtonLink href="/leaderboard" variant="outline" className="mt-6 w-40">
                        Leaderboard
                    </ButtonLink>
                </div>

            </div>
        </main>
    );
}
