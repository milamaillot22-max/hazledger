import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { routes } from "@/config/site";
import { PrintButton } from "@/features/team-access/components/print-button";
import { PrintDurabilityTips } from "@/features/team-access/components/print-durability-tips";
import { QrPoster } from "@/features/team-access/components/qr-poster";
import { getTeamAccess, renderQrSvg } from "@/features/team-access/queries";
import { requirePlan } from "@/features/billing/server";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.teamAccess.printMeta };
}

export default async function PrintPosterPage({ searchParams }: PageProps<"/dashboard/team-access/print">) {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={routes.teamAccess} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
          <ArrowLeft className="size-4" />
          {t.teamAccess.title}
        </Link>
        <div className="flex items-center gap-3">
          <p className="hidden text-xs text-slate-500 sm:block">{t.teamAccess.paperHint}</p>
          <PrintButton label={t.teamAccess.printPoster} />
        </div>
      </div>
      <PrintDurabilityTips className="mb-6 print:hidden" t={t} />
      <Suspense fallback={<div className="aspect-[8.5/11] animate-pulse rounded-2xl bg-slate-100" />}>
        <Poster searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Poster({ searchParams }: { searchParams: PageProps<"/dashboard/team-access/print">["searchParams"] }) {
  const { clinic } = await requirePlan();
  const [access, { area: rawArea }] = await Promise.all([getTeamAccess(clinic.id), searchParams]);
  let room: { id: string; name: string } | null = null;
  if (typeof rawArea === "string" && /^[0-9a-f-]{36}$/i.test(rawArea)) {
    const supabase = await createClient();
    const { data } = await supabase.from("work_areas").select("id, name").eq("clinic_id", clinic.id).eq("id", rawArea).maybeSingle();
    room = data;
  }
  // A room poster opens the same page on that room's products.
  const url = room ? `${access.url}?area=${room.id}` : access.url;
  const svg = await renderQrSvg(url);
  return <QrPoster clinicName={clinic.name} qrSvg={svg} url={url} room={room?.name} country={clinic.country} province={clinic.state} />;
}
