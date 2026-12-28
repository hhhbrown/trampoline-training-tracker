import { dateLabel, trainingDateKey } from "@/domain/training/training-date";

type BounceRecord = {
    id: number;
    recorded_at: string;
    difficulty: number;
    highest_indv_bounce: number | null;
};

const series = [
    { key: "difficulty", label: "10-bounce time", color: "#b91c1c" },
    { key: "highest_indv_bounce", label: "Highest individual bounce", color: "#000000" },
] as const;

function formatSeconds(value: number | null) {
    return value == null ? "—" : value.toFixed(3);
}

export default function SeniorBounceChart({ records, unavailable }: {
    records: BounceRecord[];
    unavailable: boolean;
}) {
    const dates = records.map((record) => trainingDateKey(record.recorded_at));
    const tickStep = Math.max(1, Math.ceil(Math.max(0, ...records.flatMap((record) => [record.difficulty, record.highest_indv_bounce ?? 0])) / 4));
    const x = (index: number) => records.length === 1 ? 334 : 48 + index * 572 / (records.length - 1);
    const y = (value: number) => 210 - (value / (tickStep * 4)) * 184;

    return (
        <section aria-labelledby="senior-bounce-heading" className="rounded-[28px] border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 id="senior-bounce-heading" className="text-2xl font-extrabold tracking-tight text-zinc-950">Bounce times</h2>
            <p className="mt-1 text-sm text-zinc-600">Last 10 entries · seconds</p>
            {unavailable ? <p className="mt-4 text-sm text-amber-900">Bounce times could not be loaded.</p>
                : records.length === 0 ? <p className="mt-4 text-sm text-zinc-600">No bounce times recorded yet.</p>
                : <>
                    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-700">
                        {series.map(({ key, label, color }) => (
                            <li key={key} className="flex items-center gap-2">
                                <span aria-hidden="true" className="h-1 w-5 rounded-full" style={{ backgroundColor: color }} />
                                {label}
                            </li>
                        ))}
                    </ul>
                    <svg viewBox="0 0 640 250" className="mt-3 w-full" role="img" aria-label="Line chart of recent 10-bounce and highest individual bounce times">
                        {[0, 1, 2, 3, 4].map((tick) => (
                            <g key={tick}>
                                <line x1="48" x2="620" y1={y(tick * tickStep)} y2={y(tick * tickStep)} stroke="#e4e4e7" />
                                <text x="39" y={y(tick * tickStep)} textAnchor="end" dominantBaseline="middle" fill="#52525b" fontSize="16">{tick * tickStep}</text>
                            </g>
                        ))}
                        {dates.map((date, index) => (index === 0 || index === dates.length - 1) && (
                            <text key={records[index].id} x={x(index)} y="238" textAnchor={dates.length === 1 ? "middle" : index === 0 ? "start" : "end"} fill="#52525b" fontSize="16">
                                {dateLabel(date, { month: "short", day: "numeric" })}
                            </text>
                        ))}
                        {series.map(({ key, label, color }) => (
                            <g key={key} fill={color} stroke={color}>
                                {records.map((record, index) => {
                                    const value = record[key];
                                    if (value == null) return null;
                                    const previous = records[index - 1]?.[key];
                                    return <g key={record.id}>
                                        {previous != null && <line x1={x(index - 1)} y1={y(previous)} x2={x(index)} y2={y(value)} strokeWidth="2.5" />}
                                        <circle cx={x(index)} cy={y(value)} r="4" stroke="white" strokeWidth="1">
                                            <title>{dateLabel(dates[index], { month: "short", day: "numeric", year: "numeric" })} · {label} · {formatSeconds(value)} seconds</title>
                                        </circle>
                                    </g>;
                                })}
                            </g>
                        ))}
                    </svg>
                    <details className="mt-2 text-sm text-zinc-700">
                        <summary className="cursor-pointer font-semibold">View recorded times</summary>
                        <table className="mt-2 w-full text-left">
                            <thead><tr className="border-b border-zinc-200">
                                <th scope="col" className="py-2 pr-2">Date</th>
                                {series.map(({ key, label }) => <th key={key} scope="col" className="py-2 pl-2 text-right">{label}</th>)}
                            </tr></thead>
                            <tbody>{records.map((record, index) => (
                                <tr key={record.id} className="border-b border-zinc-100 tabular-nums">
                                    <td className="py-2 pr-2">{dateLabel(dates[index], { month: "short", day: "numeric", year: "numeric" })}</td>
                                    {series.map(({ key }) => <td key={key} className="py-2 pl-2 text-right">{formatSeconds(record[key])}</td>)}
                                </tr>
                            ))}</tbody>
                        </table>
                    </details>
                </>}
        </section>
    );
}
