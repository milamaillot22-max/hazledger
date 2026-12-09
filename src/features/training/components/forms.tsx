"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, UserPlus, GraduationCap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addStaffMember, recordTrainingSession, type FormState } from "@/features/training/actions";
import type { TrainingTopic } from "@/features/training/status";

const FIELD =
  "h-11 rounded-xl border-slate-200 bg-white px-3.5 text-[15px] shadow-xs focus-visible:border-primary focus-visible:ring-sky-100";

function Submit({ children, icon: Icon }: { children: React.ReactNode; icon: typeof UserPlus }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Icon data-icon="inline-start" />}
      {children}
    </Button>
  );
}

function Feedback({ state }: { state: FormState }) {
  if (state.status === "idle" || !state.message) return null;
  const ok = state.status === "ok";
  return (
    <p
      role={ok ? "status" : "alert"}
      className={
        ok
          ? "flex items-center gap-2 rounded-xl bg-brand-soft px-3 py-2 text-sm text-sky-800"
          : "flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"
      }
    >
      {ok ? <CheckCircle2 className="size-4 shrink-0" /> : <AlertCircle className="size-4 shrink-0" />}
      {state.message}
    </p>
  );
}

/** Clears the form after a successful save. */
function useResetOnSuccess(state: FormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "ok") ref.current?.reset();
  }, [state]);
  return ref;
}

export function AddStaffForm() {
  const [state, action] = useActionState<FormState, FormData>(addStaffMember, { status: "idle" });
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="space-y-1.5">
          <Label htmlFor="full_name" className="text-slate-700">
            Full name
          </Label>
          <Input
            id="full_name"
            name="full_name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="off"
            className={FIELD}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="job_title" className="text-slate-700">
            Role <span className="font-normal text-slate-400">(optional)</span>
          </Label>
          <Input id="job_title" name="job_title" maxLength={80} placeholder="Dental assistant" className={FIELD} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="started_on" className="text-slate-700">
            Start date <span className="font-normal text-slate-400">(optional)</span>
          </Label>
          <Input id="started_on" name="started_on" type="date" className={FIELD} />
        </div>
      </div>
      <Feedback state={state} />
      <Submit icon={UserPlus}>Add to staff</Submit>
    </form>
  );
}

export function TrainingSessionForm({
  staff,
  today,
  topics,
}: {
  topics: Record<TrainingTopic, string>;
  staff: { id: string; full_name: string; job_title: string | null }[];
  today: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(recordTrainingSession, { status: "idle" });
  const ref = useResetOnSuccess(state);

  if (staff.length === 0) {
    return <p className="text-sm text-slate-600">Add your team first, then record who attended each training.</p>;
  }

  return (
    <form ref={ref} action={action} className="space-y-5">
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Who attended?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {staff.map((s) => (
            <label
              key={s.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 has-checked:border-primary has-checked:bg-brand-soft"
            >
              <input type="checkbox" name="staff_ids" value={s.id} className="size-4 accent-[#1557b0]" />
              <span className="min-w-0">
                <span className="block truncate text-[15px] text-slate-900">{s.full_name}</span>
                {s.job_title ? <span className="block truncate text-xs text-slate-500">{s.job_title}</span> : null}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="topic" className="text-slate-700">
            Type of training
          </Label>
          <select id="topic" name="topic" defaultValue="initial" className={`${FIELD} w-full border`}>
            {Object.entries(topics).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="trained_on" className="text-slate-700">
            Date
          </Label>
          <Input
            id="trained_on"
            name="trained_on"
            type="date"
            required
            max={today}
            defaultValue={today}
            className={FIELD}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="trainer" className="text-slate-700">
            Given by <span className="font-normal text-slate-400">(optional)</span>
          </Label>
          <Input id="trainer" name="trainer" maxLength={120} placeholder="Practice manager" className={FIELD} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="notes" className="text-slate-700">
            Covered <span className="font-normal text-slate-400">(optional)</span>
          </Label>
          <Input
            id="notes"
            name="notes"
            maxLength={1000}
            placeholder="Labels, SDS access via QR, new etchant"
            className={FIELD}
          />
        </div>
      </div>
      <Feedback state={state} />
      <Submit icon={GraduationCap}>Record training</Submit>
    </form>
  );
}
