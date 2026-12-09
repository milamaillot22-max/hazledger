"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, ClipboardCheck, Loader2, Plus, Save, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  addSharpsInjury,
  markBbpPlanReviewed,
  recordBbpTraining,
  recordDeviceReview,
  saveBbpProgram,
  setHbvStatus,
  setStaffExposure,
  type BbpFormState,
} from "@/features/bloodborne/actions";
import { HBV_STATUSES, TRAINING_ELEMENTS, TRAINING_KINDS, type BbpProgram, type ExposureJob } from "@/features/bloodborne/check";
import { cn } from "@/lib/utils";

const FIELD =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[15px] shadow-xs outline-none focus:border-primary focus:ring-4 focus:ring-sky-100";
const LABEL = "text-sm font-medium text-slate-700";
const IDLE: BbpFormState = { status: "idle" };

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <Save />}
      {children}
    </Button>
  );
}

export function Feedback({ state }: { state: BbpFormState }) {
  if (state.status === "idle" || !state.message) return null;
  const ok = state.status === "ok";
  return (
    <p
      role={ok ? "status" : "alert"}
      className={cn(
        "flex items-center gap-2 rounded-xl px-3 py-2 text-sm",
        ok ? "bg-brand-soft text-sky-800" : "bg-red-50 text-red-800"
      )}
    >
      {ok ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
      {state.message}
    </p>
  );
}

function useResetOnSuccess(state: BbpFormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "ok") ref.current?.reset();
  }, [state]);
  return ref;
}

function Area({ name, label, hint, defaultValue }: { name: string; label: string; hint: string; defaultValue: string | null }) {
  return (
    <label className="block space-y-1.5">
      <span className={LABEL}>{label}</span>
      <textarea name={name} defaultValue={defaultValue ?? ""} maxLength={2000} rows={3} placeholder={hint} className={FIELD} />
    </label>
  );
}

const EXAMPLE_JOBS: ExposureJob[] = [
  { title: "Dentist / physician", exposure: "all", tasks: [] },
  { title: "Hygienist / nurse / assistant", exposure: "all", tasks: [] },
  { title: "Front desk", exposure: "some", tasks: [] },
];

/** Exposure determination (c)(2) and the plan's methods of compliance. */
export function ProgramForm({ program, isVet }: { program: BbpProgram | null; isVet: boolean }) {
  const [state, action] = useActionState(saveBbpProgram, IDLE);
  const [jobs, setJobs] = useState<ExposureJob[]>(program?.exposure_jobs.length ? program.exposure_jobs : EXAMPLE_JOBS);
  const update = (i: number, patch: Partial<ExposureJob>) => setJobs(jobs.map((j, k) => (k === i ? { ...j, ...patch } : j)));

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="exposure_jobs" value={JSON.stringify(jobs)} />
      {isVet && (
        <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <input type="checkbox" name="applies" defaultChecked={program?.applies ?? false} className="mt-0.5" />
          Our employees can be exposed to human blood or other potentially infectious materials.
        </label>
      )}
      {!isVet && <input type="hidden" name="applies" value="on" />}

      <div>
        <p className={LABEL}>Jobs with exposure to blood or OPIM</p>
        <p className="text-xs text-slate-500">
          Decide without regard to gloves or other PPE. For jobs where only some employees are exposed, list the tasks. 29 CFR
          1910.1030(c)(2)
        </p>
        <ul className="mt-2 space-y-2">
          {jobs.map((j, i) => (
            <li key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={j.title}
                  onChange={(e) => update(i, { title: e.target.value })}
                  maxLength={80}
                  placeholder="Job title"
                  aria-label="Job title"
                  className={cn(FIELD, "min-w-48 flex-1")}
                />
                <select
                  value={j.exposure}
                  onChange={(e) => update(i, { exposure: e.target.value as "all" | "some" })}
                  aria-label="Exposure"
                  className={cn(FIELD, "w-auto")}
                >
                  <option value="all">All employees in this job are exposed</option>
                  <option value="some">Only some are exposed</option>
                </select>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove job" onClick={() => setJobs(jobs.filter((_, k) => k !== i))}>
                  <Trash2 />
                </Button>
              </div>
              {j.exposure === "some" && (
                <textarea
                  value={j.tasks.join("\n")}
                  onChange={(e) => update(i, { tasks: e.target.value.split("\n") })}
                  rows={2}
                  placeholder="Tasks that cause exposure, one per line (e.g. handling used instruments)"
                  aria-label="Exposure tasks"
                  className={cn(FIELD, "mt-2")}
                />
              )}
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setJobs([...jobs, { title: "", exposure: "all", tasks: [] }])}>
          <Plus /> Add a job
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Area
          name="engineering_controls"
          label="Engineering controls (d)(2)"
          hint="Sharps containers in every room, safety scalpels and syringes, needle recapping devices…"
          defaultValue={program?.engineering_controls ?? null}
        />
        <Area
          name="work_practices"
          label="Work practices (d)(2)"
          hint="No two-handed recapping, hand washing after glove removal, no food in treatment areas…"
          defaultValue={program?.work_practices ?? null}
        />
        <Area
          name="ppe"
          label="Personal protective equipment, provided free (d)(3)"
          hint="Gloves, masks, protective eyewear or face shields, gowns; where they are kept…"
          defaultValue={program?.ppe ?? null}
        />
        <Area
          name="housekeeping"
          label="Housekeeping, regulated waste, laundry (d)(4)"
          hint="Surface disinfection schedule, red bags and sharps disposal, waste hauler, laundry service…"
          defaultValue={program?.housekeeping ?? null}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block space-y-1.5">
          <span className={LABEL}>Who gives the hepatitis B vaccine (f)</span>
          <input name="hbv_provider" defaultValue={program?.hbv_provider ?? ""} maxLength={300} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Who sees an employee after an exposure (f)(3)</span>
          <input name="post_exposure_provider" defaultValue={program?.post_exposure_provider ?? ""} maxLength={300} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Where employees find the plan (c)(1)(iii)</span>
          <input name="plan_location" defaultValue={program?.plan_location ?? ""} maxLength={300} placeholder="Binder at the front desk" className={FIELD} />
        </label>
      </div>
      <Feedback state={state} />
      <Submit>Save the plan</Submit>
    </form>
  );
}

export function ReviewedButton({ disabled }: { disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<BbpFormState>(IDLE);
  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" disabled={disabled || pending} onClick={() => start(async () => setState(await markBbpPlanReviewed()))}>
        {pending ? <Loader2 className="animate-spin" /> : <ClipboardCheck />}
        I reviewed the plan today
      </Button>
      <Feedback state={state} />
    </div>
  );
}

export function ExposureToggle({ staffId, value }: { staffId: string; value: boolean | null }) {
  const [pending, start] = useTransition();
  const choose = (exposure: boolean) => start(async () => void (await setStaffExposure({ staffId, exposure })));
  return (
    <div className="flex rounded-full bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="Occupational exposure">
      {([true, false] as const).map((v) => (
        <button
          key={String(v)}
          type="button"
          disabled={pending}
          aria-pressed={value === v}
          onClick={() => choose(v)}
          className={cn("rounded-full px-2.5 py-1", value === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
        >
          {v ? "Exposed" : "Not exposed"}
        </button>
      ))}
    </div>
  );
}

export function HbvForm({
  staffId,
  current,
}: {
  staffId: string;
  current: { status: string; offered_on: string | null; declination_signed_on: string | null } | null;
}) {
  const [state, action] = useActionState(setHbvStatus, IDLE);
  const [status, setStatus] = useState(current?.status ?? "");
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="staffId" value={staffId} />
      <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Hepatitis B status" className={cn(FIELD, "w-auto py-1.5 text-sm")}>
        <option value="">Not recorded</option>
        {Object.entries(HBV_STATUSES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1 text-xs text-slate-500">
        Offered
        <input type="date" name="offered_on" defaultValue={current?.offered_on ?? ""} className={cn(FIELD, "w-auto py-1 text-sm")} />
      </label>
      {status === "declined" && (
        <label className="flex items-center gap-1 text-xs text-slate-500">
          Declination signed
          <input
            type="date"
            name="declination_signed_on"
            required
            defaultValue={current?.declination_signed_on ?? ""}
            className={cn(FIELD, "w-auto py-1 text-sm")}
          />
        </label>
      )}
      <SmallSave />
      {state.status === "error" && <span className="text-xs text-red-700">{state.message}</span>}
      {state.status === "ok" && <CheckCircle2 className="size-4 text-emerald-600" aria-label="Saved" />}
    </form>
  );
}

function SmallSave() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="outline" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      Save
    </Button>
  );
}

export function TrainingForm({ staff, today }: { staff: { id: string; full_name: string; exposed: boolean }[]; today: string }) {
  const [state, action] = useActionState(recordBbpTraining, IDLE);
  const ref = useResetOnSuccess(state);
  const [summary, setSummary] = useState("Covered all 14 elements of 29 CFR 1910.1030(g)(2)(vii): " + TRAINING_ELEMENTS.join("; ") + ".");
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1.5">
          <span className={LABEL}>Date</span>
          <input type="date" name="trained_on" required max={today} defaultValue={today} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Type</span>
          <select name="kind" defaultValue="annual" className={FIELD}>
            {Object.entries(TRAINING_KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Trainer</span>
          <input name="trainer_name" required maxLength={120} className={FIELD} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className={LABEL}>Trainer&apos;s qualifications (g)(2)(viii)</span>
        <input
          name="trainer_qualifications"
          required
          maxLength={500}
          placeholder="e.g. DDS, 15 years of clinical practice, infection control coordinator"
          className={FIELD}
        />
      </label>
      <label className="block space-y-1.5">
        <span className={LABEL}>Content or summary (h)(2)(i)(B)</span>
        <textarea name="content_summary" required rows={4} maxLength={2000} value={summary} onChange={(e) => setSummary(e.target.value)} className={FIELD} />
        <span className="text-xs text-slate-500">Edit it if the session covered only some elements (for example a short update).</span>
      </label>
      <fieldset>
        <legend className={LABEL}>Who attended</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {staff.map((s) => (
            <label key={s.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
              <input type="checkbox" name="attendees" value={s.id} defaultChecked={s.exposed} />
              {s.full_name}
            </label>
          ))}
          {staff.length === 0 && <p className="text-sm text-slate-500">Add your employees on the Training page first.</p>}
        </div>
      </fieldset>
      <Feedback state={state} />
      <Submit>Record the training</Submit>
    </form>
  );
}

export function DeviceReviewForm({ today }: { today: string }) {
  const [state, action] = useActionState(recordDeviceReview, IDLE);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <label className="block space-y-1.5">
          <span className={LABEL}>Date</span>
          <input type="date" name="reviewed_on" required max={today} defaultValue={today} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Devices considered (c)(1)(iv)(B)</span>
          <input
            name="devices_considered"
            required
            maxLength={2000}
            placeholder="Safety syringes, self-sheathing anesthetic needles, safety scalpels…"
            className={FIELD}
          />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className={LABEL}>Devices chosen and why</span>
        <input name="devices_selected" maxLength={2000} placeholder="Adopted… / kept current devices because…" className={FIELD} />
      </label>
      <label className="block space-y-1.5">
        <span className={LABEL}>Input from front-line employees (c)(1)(v)</span>
        <textarea
          name="employee_input"
          required
          rows={2}
          maxLength={2000}
          placeholder="Names of the non-managerial employees who do patient care and what they said"
          className={FIELD}
        />
      </label>
      <Feedback state={state} />
      <Submit>Record the review</Submit>
    </form>
  );
}

export function SharpsForm({ today }: { today: string }) {
  const [state, action] = useActionState(addSharpsInjury, IDLE);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <label className="block space-y-1.5">
          <span className={LABEL}>Date</span>
          <input type="date" name="occurred_on" required max={today} defaultValue={today} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Type of device</span>
          <input name="device_type" required maxLength={200} placeholder="Syringe, scaler, bur…" className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Brand</span>
          <input name="device_brand" maxLength={200} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Work area</span>
          <input name="work_area" required maxLength={200} placeholder="Operatory 2" className={FIELD} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className={LABEL}>How it happened</span>
        <textarea name="description" required rows={2} maxLength={2000} className={FIELD} />
        <span className="text-xs text-slate-500">Do not write the employee&apos;s name: the log protects their confidentiality (h)(5)(i).</span>
      </label>
      <Feedback state={state} />
      <Submit>Add to the log</Submit>
    </form>
  );
}
