import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";

import { routes } from "@/config/site";
import { requirePlan } from "@/features/billing/server";
import { AddRoomForm, RoomCell, RoomHeader } from "@/features/sds/components/room-map";
import { roomCoverage, roomSuggestions } from "@/features/sds/rooms";
import { getMessages } from "@/lib/i18n/locale";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.rooms.metaTitle };
}

export default async function RoomsPage() {
  const { t } = await getMessages();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href={routes.sdsLibrary} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-primary">
        <ArrowLeft className="size-4" />
        {t.rooms.back}
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-900 sm:text-3xl">{t.rooms.title}</h1>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <Rooms />
      </Suspense>
    </div>
  );
}

async function Rooms() {
  const [{ clinic }, { locale, t }] = await Promise.all([requirePlan(), getMessages()]);
  const m = t.rooms;
  const canEdit = clinic.role === "owner" || clinic.role === "admin";
  const supabase = await createClient();
  const [docsRes, areasRes, linksRes] = await Promise.all([
    supabase
      .from("sds_documents")
      .select("id, product_name, manufacturer")
      .eq("clinic_id", clinic.id)
      .eq("status", "current")
      .is("archived_at", null)
      .order("product_name"),
    supabase.from("work_areas").select("id, name").eq("clinic_id", clinic.id).order("name"),
    supabase.from("sds_work_areas").select("sds_id, area_id").eq("clinic_id", clinic.id),
  ]);
  for (const r of [docsRes, areasRes, linksRes]) if (r.error) throw new Error(`Failed to load the room map: ${r.error.message}`);
  const areas = areasRes.data ?? [];
  const links = linksRes.data ?? [];
  const docs = (docsRes.data ?? []).map((d) => ({ ...d, area_ids: links.filter((l) => l.sds_id === d.id).map((l) => l.area_id) }));
  const { unplaced, counts } = roomCoverage(docs, areas);

  return (
    <>
      <p className="mt-1 max-w-3xl text-[15px] text-slate-600">{clinic.country === "CA" ? m.introCa : m.introUs}</p>
      <div className="mt-6 space-y-6">
        {canEdit && (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">{m.rooms}</h2>
            <div className="mt-3">
              <AddRoomForm suggestions={roomSuggestions(clinic.practiceType, m.suggestions)} existing={areas.map((a) => a.name)} locale={locale} />
            </div>
          </section>
        )}

        {areas.length > 0 && docs.length > 0 && (
          <section className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {unplaced > 0 && (
              <p className="border-b border-slate-100 bg-amber-50 px-5 py-2.5 text-sm text-amber-800">
                {m.unplaced(unplaced)}
              </p>
            )}
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="sticky left-0 bg-white px-5 py-3 text-left font-semibold text-slate-900">{m.product}</th>
                  {areas.map((a) => (
                    <th key={a.id} className="px-2 py-3">
                      <RoomHeader area={a} count={counts.get(a.id) ?? 0} canEdit={canEdit} locale={locale} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.id} className="border-b border-slate-50 last:border-0">
                    <td className="sticky left-0 bg-white px-5 py-2.5">
                      <p className="font-medium text-slate-900">{d.product_name ?? "—"}</p>
                      <p className="text-xs text-slate-500">{d.manufacturer ?? ""}</p>
                    </td>
                    {areas.map((a) => (
                      <td key={a.id} className="px-2 py-2.5 text-center">
                        <RoomCell
                          sdsId={d.id}
                          areaId={a.id}
                          checked={d.area_ids.includes(a.id)}
                          canEdit={canEdit}
                          label={m.productIn(d.product_name, a.name)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        {docs.length === 0 && <p className="text-sm text-slate-600">{m.empty}</p>}
      </div>
    </>
  );
}
