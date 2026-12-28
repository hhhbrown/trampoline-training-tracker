import { getPrintablePlans } from "@/backend/services/routines";
import PrintablePlanSheet from "@/frontend/components/PrintablePlanSheet";

type PageProps = {
    params: Promise<{ coachId: string }>;
};

export default async function PrintPlansPage({ params }: PageProps) {
    const { coachId } = await params;
    const result = await getPrintablePlans(Number(coachId));
    if (result.error !== null) return <p className="p-8 text-red-600">{result.error}</p>;

    return (
        <main className="bg-white">
            {result.sheets.map(sheet => <PrintablePlanSheet key={sheet.athlete.id} {...sheet} />)}
        </main>
    );
}
