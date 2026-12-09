"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Copy, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import {
  approveTrainingModule,
  assignTrainingModule,
  generateTrainingModule,
  startWhmisCourse,
  withdrawAssignment,
} from "@/features/training/module-actions";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";

export function GenerateModuleButton({
  sdsId,
  label,
  disabled,
  locale = "en",
}: {
  sdsId: string;
  label?: string;
  disabled?: boolean;
  locale?: UiLocale;
}) {
  const m = messagesFor(locale).modules;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await generateTrainingModule({ sdsId });
            if (!r.ok) setError(r.error);
            else if (r.moduleId) router.push(`${routes.trainingModules}/${r.moduleId}`);
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} {pending ? m.writing : (label ?? m.write)}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

export function StartWhmisCourseButton({ disabled, locale = "en" }: { disabled?: boolean; locale?: UiLocale }) {
  const m = messagesFor(locale).modules.controls;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await startWhmisCourse();
            if (!r.ok) setError(r.error);
            else router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} {m.openCourse}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

export function ApproveModule({
  id,
  notes,
  approved,
  disabled,
  placeholder,
  locale = "en",
}: {
  id: string;
  notes: string;
  approved: boolean;
  disabled?: boolean;
  placeholder?: string;
  locale?: UiLocale;
}) {
  const m = messagesFor(locale).modules.controls;
  const [value, setValue] = useState(notes);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-slate-800">
        {m.notesLabel}
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={1000}
          rows={3}
          disabled={disabled}
          placeholder={placeholder ?? m.notesPlaceholder}
          className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={disabled || pending}
          onClick={() =>
            start(async () => {
              const r = await approveTrainingModule({ id, practiceNotes: value });
              setMsg(r.ok ? { ok: true, text: m.approvedMsg } : { ok: false, text: r.error });
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Check />} {approved ? m.saveApproved : m.approveForTeam}
        </Button>
        {msg && <span className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</span>}
      </div>
    </div>
  );
}

export function AssignModule({
  moduleId,
  staff,
  disabled,
  locale = "en",
}: {
  moduleId: string;
  staff: { id: string; name: string; suggested: boolean }[];
  disabled?: boolean;
  locale?: UiLocale;
}) {
  const m = messagesFor(locale).modules.controls;
  const [selected, setSelected] = useState(() => new Set(staff.filter((s) => s.suggested).map((s) => s.id)));
  const [pending, start] = useTransition();
  const [links, setLinks] = useState<{ name: string; url: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (staff.length === 0) return <p className="text-sm text-slate-500">{m.addStaffFirst}</p>;
  return (
    <div className="space-y-3">
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {staff.map((s) => (
          <li key={s.id}>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={selected.has(s.id)}
                disabled={disabled}
                onChange={(e) => {
                  const next = new Set(selected);
                  if (e.target.checked) next.add(s.id);
                  else next.delete(s.id);
                  setSelected(next);
                }}
              />
              {s.name}
            </label>
          </li>
        ))}
      </ul>
      <Button
        disabled={disabled || pending || selected.size === 0}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await assignTrainingModule({ moduleId, staffIds: [...selected] });
            if (r.ok) {
              setLinks(r.links);
              setSelected(new Set());
            } else setError(r.error);
          })
        }
      >
        {pending && <Loader2 className="animate-spin" />} {m.createLinks(selected.size)}
      </Button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {links && (
        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <p className="text-sm font-medium text-slate-800">{m.sendLinks}</p>
          <ul className="mt-2 space-y-1.5">
            {links.map((l) => (
              <li key={l.url} className="flex items-center gap-2 text-sm">
                <span className="w-36 shrink-0 truncate font-medium text-slate-700">{l.name}</span>
                <code className="min-w-0 flex-1 truncate text-xs text-slate-600">{l.url}</code>
                <CopyText value={l.url} locale={locale} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function CopyText({ value, locale = "en" }: { value: string; locale?: UiLocale }) {
  const m = messagesFor(locale).modules.controls;
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked: the link is still selectable.
        }
      }}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? m.copied : m.copy}
    </button>
  );
}

export function WithdrawLink({ id, locale = "en" }: { id: string; locale?: UiLocale }) {
  const m = messagesFor(locale).modules.controls;
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await withdrawAssignment({ id })))}
      className="text-xs font-medium text-slate-500 hover:text-red-600 disabled:opacity-50"
    >
      {m.withdraw}
    </button>
  );
}
