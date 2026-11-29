import { redirect } from "next/navigation";
import { SectionPage } from "@/components/section-page";
import { ChartScanner } from "@/components/chart-scanner";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ScannerPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return <SectionPage eyebrow="AI CHART REVIEW" title="SMC chart scanner" description="Upload a chart screenshot for an evidence-based review against the v1.082 SMC sequence. Image analysis is separate from your EA journal and never creates a live signal.">
    <ChartScanner />
  </SectionPage>;
}
