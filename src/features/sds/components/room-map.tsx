"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import { Loader2, Plus, Printer, X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { addWorkArea, removeWorkArea, setProductRoom, type RoomState } from "@/features/sds/room-actions";
import type { WorkArea } from "@/features/sds/rooms";
import { messagesFor, type UiLocale } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

const IDLE: RoomState = { status: "idle" };

export function AddRoomForm({ suggestions, existing, locale = "en" }: { suggestions: readonly string[]; existing: string[]; locale?: UiLocale }) {
  const m = messagesFor(locale).rooms;
  const [state, action, pending] = useActionState(addWorkArea, IDLE);
  const left = suggestions.filter((s) => !existing.some((e) => e.toLowerCase() === s.toLowerCase()));
  return (
    <div className="space-y-2">
      <form action={action} className="flex flex-wrap gap-2">
        <input
          name="name"
          required
          minLength={2}
          maxLength={60}
          placeholder={m.namePlaceholder}
          aria-label={m.nameLabel}
          className="h-10 min-w-56 flex-1 rounded-xl border border-slate-200 px-3 text-[15px] outline-none focus:border-primary"
        />
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Plus />} {m.add}
        </Button>
      </form>
      {left.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          {m.quickAdd}
          {left.map((s) => (
            <form key={s} action={action}>
              <input type="hidden" name="name" value={s} />
              <button type="submit" disabled={pending} className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-200">
                + {s}
              </button>
            </form>
          ))}
        </div>
      )}
      {state.status === "error" && <p className="text-sm text-red-700">{state.message}</p>}
    </div>
  );
}

export function RoomHeader({ area, count, canEdit, locale = "en" }: { area: WorkArea; count: number; canEdit: boolean; locale?: UiLocale }) {
  const m = messagesFor(locale).rooms;
  const [pending, start] = useTransition();
  return (
    <div className="flex min-w-24 flex-col items-center gap-1">
      <span className="text-xs font-semibold text-slate-900">{area.name}</span>
      <span className="text-[11px] text-slate-500">{m.count(count)}</span>
      <div className="flex items-center gap-1 print:hidden">
        <Link
          href={`${routes.teamAccessPrint}?area=${area.id}`}
          className="inline-flex size-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
          aria-label={m.printPoster(area.name)}
          title={m.printTitle}
        >
          <Printer className="size-3.5" />
        </Link>
        {canEdit && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (window.confirm(m.confirmRemove(area.name))) start(() => removeWorkArea({ areaId: area.id }));
            }}
            className="inline-flex size-6 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600"
            aria-label={m.remove(area.name)}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function RoomCell({ sdsId, areaId, checked, canEdit, label }: { sdsId: string; areaId: string; checked: boolean; canEdit: boolean; label: string }) {
  const [optimistic, setOptimistic] = useOptimistic(checked);
  const [, start] = useTransition();
  return (
    <input
      type="checkbox"
      checked={optimistic}
      disabled={!canEdit}
      aria-label={label}
      onChange={(e) => {
        const on = e.target.checked;
        start(async () => {
          setOptimistic(on);
          await setProductRoom({ sdsId, areaId, on });
        });
      }}
      className={cn("size-4.5 accent-primary", canEdit && "cursor-pointer")}
    />
  );
}
