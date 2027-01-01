import { ButtonLink } from "@/frontend/components/Button";
import { getCoaches } from "@/backend/services/directory";
import BackLink from "@/frontend/components/BackLink";

export const dynamic = "force-dynamic";

export default async function CoachPage() {
    const coaches = await getCoaches("id");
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
                                href={`/coach/${coach.id}/athletes`} variant="dark">
                                {coach.name}
                            </ButtonLink>
                        ))}
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-2">
                        <ButtonLink href="/leaderboard" variant="outline">Leaderboard</ButtonLink>
                        <ButtonLink href="/coach/resources">Resources</ButtonLink>
                    </div>
                </div>

            </div>
        </main>
    );
}
