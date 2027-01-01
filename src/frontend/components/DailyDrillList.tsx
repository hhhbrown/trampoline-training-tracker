import type { DailyDrills } from "@/backend/services/schedule";

export default function DailyDrillList({ exercises }: Pick<DailyDrills, "exercises">) {
    if (exercises === null) return <p role="alert">Unable to load drills. Please reload the page.</p>;
    if (!exercises.length) return <p>No drills assigned today.</p>;

    return (
        <ol className="list-decimal space-y-1 pl-5">
            {exercises.map((exercise, index) => (
                <li key={index} className="whitespace-pre-wrap [overflow-wrap:anywhere]">{exercise}</li>
            ))}
        </ol>
    );
}
