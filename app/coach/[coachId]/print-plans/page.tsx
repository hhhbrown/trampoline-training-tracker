import { trampolineOptionalColumns } from "@/lib/trampoline-optionals";
import { loadDmtDDLookup } from "@/lib/dmt-dd";
import { competesInEvent } from "@/lib/athlete-events";
import { emptyDmtSet, loadDmtSets } from "@/lib/dmt-sets";
import { createClient } from "@/lib/supabase/server";
import PrintablePlanSheet from "./PrintablePlanSheet";

type PageProps = {
  params: Promise<{ coachId: string }>;
};

export default async function PrintPlansPage({ params }: PageProps) {
  const { coachId } = await params;
  const supabase = await createClient();

  const { data: athletes, error } = await supabase
    .from("athletes")
    .select("id, name, level, dmt_level")
    .eq("coach_id", Number(coachId))
    .order("name");

  if (error) {
    return <p className="p-8 text-red-600">Error: {error.message}</p>;
  }

  const dmtDD = athletes?.some((athlete) => competesInEvent(athlete.dmt_level))
    ? await loadDmtDDLookup(supabase) : { entries: [], error: null };
  return (
    <main className="bg-white">
      {await Promise.all(
        (athletes ?? []).map(async (athlete) => {
          const { data: plan } = await supabase
            .from("plans")
            .select("id")
            .eq("athlete_id", athlete.id)
            .maybeSingle();

          const { data: planItems } = plan
            ? await supabase
                .from("plan_items")
                .select("id, name, target")
                .eq("plan_id", plan.id)
                .order("sort_order")
            .order("id")
            : { data: [] };

          const { data: routines } = await supabase
            .from("routines")
            .select(`compulsory, custom_compulsory, ${trampolineOptionalColumns}, skills, notes`)
            .eq("athlete_id", athlete.id)
            .maybeSingle();

          const dmt = competesInEvent(athlete.dmt_level)
            ? await loadDmtSets(supabase, athlete.id, athlete.dmt_level) : { drafts: [emptyDmtSet()], error: null };
          return (
            <PrintablePlanSheet
              key={athlete.id}
              athlete={athlete}
              planItems={planItems ?? []}
              routines={routines}
              dmtSets={dmt.drafts}
              dmtError={dmt.error}
              dmtDDLookup={dmtDD.entries}
              dmtDDLookupError={dmtDD.error}
            />
          );
        })
      )}
    </main>
  );
}
