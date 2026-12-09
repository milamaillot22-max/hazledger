import { AlertTriangle, CheckCircle2, Clock3, UserMinus, UserRound, Undo2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteTrainingRecord, markStaffLeft, markStaffReturned } from "@/features/training/actions";
import { AddStaffForm, TrainingSessionForm } from "@/features/training/components/forms";
import type { StaffRow, TrainingOverview, TrainingRow } from "@/features/training/queries";
import {
  lastTrainingByStaff,
  summarizeTraining,
  trainingTopics,
  type TrainingStatus,
  type TrainingTopic,
} from "@/features/training/status";
import { cn } from "@/lib/utils";

/** MM/DD/YYYY for US clinics, YYYY-MM-DD for Canadian clinics. */
function formatDate(iso: string | null, country: string) {
  if (!iso) return "—";
  if (country === "CA") return iso.slice(0, 10);
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${m}/${d}/${y}`;
}

const STATUS_STYLE: Record<
  TrainingStatus["kind"],
  { label: (s: TrainingStatus) => string; icon: typeof CheckCircle2; cls: string }
> = {
  up_to_date: {
    label: () => "Up to date",
    icon: CheckCircle2,
    cls: "bg-success-soft text-emerald-700 ring-emerald-100",
  },
  needs_initial: {
    label: () => "Needs initial training",
    icon: AlertTriangle,
    cls: "bg-amber-50 text-amber-800 ring-amber-100",
  },
  new_products: {
    label: (s) => {
      const n = s.kind === "new_products" ? s.count : 0;
      return `${n} new ${n === 1 ? "product" : "products"} since last training`;
    },
    icon: Clock3,
    cls: "bg-brand-soft text-sky-800 ring-sky-100",
  },
  former: { label: () => "Left the practice", icon: UserMinus, cls: "bg-slate-100 text-slate-600 ring-slate-200" },
};

function StatusBadge({ status }: { status: TrainingStatus }) {
  const s = STATUS_STYLE[status.kind];
  const Icon = s.icon;
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", s.cls)}
    >
      <Icon className="size-3.5" />
      {s.label(status)}
    </span>
  );
}

export function TrainingView({
  clinicName,
  canEdit,
  overview,
  today,
  country,
}: {
  clinicName: string;
  canEdit: boolean;
  overview: TrainingOverview;
  today: string;
  country: string;
}) {
  const date = (iso: string | null) => formatDate(iso, country);
  const topics = trainingTopics(country);
  const { staff, records, productsAddedOn } = overview;
  const { statuses, totals } = summarizeTraining(staff, records, productsAddedOn, today);
  const last = lastTrainingByStaff(records);
  const active = staff.filter((s) => statuses.get(s.id)?.kind !== "former");
  const former = staff.filter((s) => statuses.get(s.id)?.kind === "former");
  const names = new Map(staff.map((s) => [s.id, s.full_name]));

  return (
    <>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:max-w-3xl sm:grid-cols-4">
        {[
          { label: "Active staff", value: totals.active, tone: "text-slate-900" },
          { label: "Up to date", value: totals.upToDate, tone: "text-emerald-700" },
          { label: "Need initial training", value: totals.needsInitial, tone: "text-amber-700" },
          { label: "New products to cover", value: totals.newProducts, tone: "text-sky-700" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
            <dt className="text-xs text-slate-500">{s.label}</dt>
            <dd className={cn("font-heading text-2xl font-semibold tabular", s.tone)}>{s.value}</dd>
          </div>
        ))}
      </dl>

      {totals.newProducts > 0 ? (
        <p className="mt-4 max-w-3xl text-sm text-slate-600">
          Products were added to your library after some people&apos;s last training. If any of them brings a hazard
          your team hasn&apos;t been trained on (a new pictogram, for example), cover it and record a &ldquo;New
          chemical hazard&rdquo; session.
        </p>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] print:block">
        <section
          aria-labelledby="staff-title"
          className="rounded-2xl border border-slate-200/80 bg-white shadow-lg shadow-slate-200/50 print:border-0 print:shadow-none"
        >
          <h2 id="staff-title" className="border-b border-slate-100 px-5 py-4 text-base font-semibold text-slate-900">
            Staff
          </h2>
          {active.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
                <UserRound className="size-5" />
              </span>
              <p className="mt-4 font-semibold text-slate-900">No staff added yet</p>
              <p className="mt-1 max-w-sm text-sm text-slate-600">
                Add everyone who may be exposed to the chemicals in your practice: clinical staff, sterilization,
                cleaning and front desk if they handle products.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {active.map((s) => (
                <StaffItem key={s.id} staff={s} status={statuses.get(s.id)!} last={last.get(s.id)} canEdit={canEdit} country={country} />
              ))}
            </ul>
          )}
          {canEdit ? (
            <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-5 print:hidden">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Add a staff member</h3>
              <AddStaffForm />
            </div>
          ) : null}
        </section>

        {canEdit ? (
          <section
            aria-labelledby="session-title"
            className="self-start rounded-2xl border border-slate-200/80 bg-white p-5 shadow-lg shadow-slate-200/50 print:hidden"
          >
            <h2 id="session-title" className="text-base font-semibold text-slate-900">
              Record a training session
            </h2>
            <p className="mt-0.5 mb-4 text-xs text-slate-500">One entry for everyone who attended.</p>
            <TrainingSessionForm
              topics={topics}
              today={today}
              staff={active.map(({ id, full_name, job_title }) => ({ id, full_name, job_title }))}
            />
          </section>
        ) : null}
      </div>

      <section
        aria-labelledby="log-title"
        className="mt-8 rounded-2xl border border-slate-200/80 bg-white print:mt-6 print:border-0"
      >
        <h2 id="log-title" className="border-b border-slate-100 px-5 py-4 text-base font-semibold text-slate-900">
          Training log
        </h2>
        {records.length === 0 ? (
          <p className="px-5 py-8 text-sm text-slate-600">No training recorded yet.</p>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 sm:hidden print:hidden">
              {records.map((r) => (
                <li key={r.id} className="flex items-start gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium text-slate-900">{names.get(r.staff_member_id) ?? "—"}</p>
                    <p className="text-slate-600">
                      {topics[r.topic as TrainingTopic] ?? r.topic} · {date(r.trained_on)}
                    </p>
                    {r.trainer || r.notes ? (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {[r.trainer, r.notes].filter(Boolean).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  {canEdit ? <DeleteRecord id={r.id} name={names.get(r.staff_member_id) ?? "this person"} /> : null}
                </li>
              ))}
            </ul>
            <div className="relative hidden overflow-x-auto sm:block print:block">
              <table className="w-full min-w-[640px] text-left text-sm print:min-w-0 print:text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-3 py-3 font-medium">Person</th>
                    <th className="px-3 py-3 font-medium">Training</th>
                    <th className="px-3 py-3 font-medium">Given by</th>
                    <th className="px-3 py-3 font-medium">Covered</th>
                    {canEdit ? (
                      <th className="w-10 px-3 py-3 print:hidden">
                        <span className="sr-only">Actions</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => (
                    <LogRow key={r.id} row={r} name={names.get(r.staff_member_id) ?? "—"} canEdit={canEdit} country={country} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {former.length > 0 ? (
        <details className="mt-6 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 print:hidden">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Former staff ({former.length}) · training history kept
          </summary>
          <ul className="mt-3 divide-y divide-slate-100">
            {former.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="text-slate-700">
                  {s.full_name}
                  <span className="text-slate-400"> · left {date(s.left_on)}</span>
                </span>
                {canEdit ? (
                  <form action={markStaffReturned}>
                    <input type="hidden" name="id" value={s.id} />
                    <Button type="submit" variant="ghost" size="lg" className="text-slate-500">
                      <Undo2 data-icon="inline-start" />
                      Back on staff
                    </Button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <p className="mt-8 hidden text-xs text-slate-500 print:block">
        {clinicName} · training log printed {date(today)}. Signature: ____________________
      </p>
    </>
  );
}

function StaffItem({
  staff,
  status,
  last,
  canEdit,
  country,
}: {
  staff: StaffRow;
  status: TrainingStatus;
  last?: { topic: string; trained_on: string };
  canEdit: boolean;
  country: string;
}) {
  const date = (iso: string | null) => formatDate(iso, country);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
      <div className="min-w-0 basis-full sm:basis-0 sm:grow">
        <p className="font-medium text-slate-900">{staff.full_name}</p>
        <p className="text-xs text-slate-500">
          {staff.job_title ?? "—"}
          {last ? ` · last trained ${date(last.trained_on)}` : " · no training on record"}
        </p>
      </div>
      <StatusBadge status={status} />
      {canEdit ? (
        <form action={markStaffLeft} className="ml-auto print:hidden">
          <input type="hidden" name="id" value={staff.id} />
          <Button
            type="submit"
            variant="ghost"
            size="lg"
            className="text-slate-500"
            aria-label={`${staff.full_name} left the practice`}
          >
            <UserMinus data-icon="inline-start" />
            Left
          </Button>
        </form>
      ) : null}
    </li>
  );
}

function LogRow({ row, name, canEdit, country }: { row: TrainingRow; name: string; canEdit: boolean; country: string }) {
  const date = (iso: string | null) => formatDate(iso, country);
  return (
    <tr className="border-b border-slate-100 align-top last:border-0">
      <td className="px-5 py-3 whitespace-nowrap text-slate-700 tabular">{date(row.trained_on)}</td>
      <td className="px-3 py-3 font-medium text-slate-900">{name}</td>
      <td className="px-3 py-3 text-slate-700">{trainingTopics(country)[row.topic as TrainingTopic] ?? row.topic}</td>
      <td className="px-3 py-3 text-slate-600">{row.trainer ?? "—"}</td>
      <td className="px-3 py-3 text-slate-600">{row.notes ?? "—"}</td>
      {canEdit ? (
        <td className="px-3 py-2 print:hidden">
          <DeleteRecord id={row.id} name={name} />
        </td>
      ) : null}
    </tr>
  );
}

function DeleteRecord({ id, name }: { id: string; name: string }) {
  return (
    <form action={deleteTrainingRecord}>
      <input type="hidden" name="id" value={id} />
      <Button
        type="submit"
        variant="ghost"
        size="icon"
        className="size-9 text-slate-400 hover:text-red-700"
        aria-label={`Delete this entry for ${name}`}
      >
        <X className="size-4" />
      </Button>
    </form>
  );
}
