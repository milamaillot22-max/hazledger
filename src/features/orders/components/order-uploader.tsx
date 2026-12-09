"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { AlertCircle, Camera, CheckCircle2, FileUp, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { processOrderUpload } from "@/features/orders/actions";
import { ORDER_FOLDER } from "@/features/orders/schema";
import { ACCEPTED_MIME_TYPES, MAX_UPLOAD_BYTES, type AcceptedMimeType } from "@/features/sds/schema";
import { createClient } from "@/lib/supabase/client";

const EXTENSIONS: Record<AcceptedMimeType, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

type Phase = { kind: "idle" } | { kind: "working"; name: string } | { kind: "done"; items: number } | { kind: "error"; message: string };

export function OrderUploader({ clinicId, disabled }: { clinicId: string; disabled?: boolean }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  async function handle(file: File) {
    if (!ACCEPTED_MIME_TYPES.includes(file.type as AcceptedMimeType)) return setPhase({ kind: "error", message: "Use a PDF, JPEG, PNG or WebP file." });
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return setPhase({ kind: "error", message: "Use a file under 20 MB." });
    const mime = file.type as AcceptedMimeType;
    const path = `${clinicId}/${ORDER_FOLDER}/${crypto.randomUUID()}.${EXTENSIONS[mime]}`;
    setPhase({ kind: "working", name: file.name });
    const { error } = await createClient().storage.from("sds-files").upload(path, file, { contentType: mime, upsert: false });
    if (error) return setPhase({ kind: "error", message: "Upload failed. Check your connection and try again." });
    start(async () => {
      const r = await processOrderUpload({ path, name: file.name, size: file.size, mime });
      setPhase(r.ok ? { kind: "done", items: r.items } : { kind: "error", message: r.error });
      router.refresh();
    });
  }

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) void handle(f);
  };

  return (
    <div className="rounded-2xl border border-dashed border-sky-200 bg-brand-soft/40 p-5" aria-live="polite">
      {phase.kind === "working" ? (
        <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Loader2 className="size-4 animate-spin text-primary" /> Reading {phase.name}… usually under a minute.
        </p>
      ) : (
        <>
          <p className="text-sm font-semibold text-slate-900">Upload an order confirmation or an invoice</p>
          <p className="mt-0.5 text-sm text-slate-600">PDF or photo. HazLedger lists the products and flags the chemicals.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={disabled} onClick={() => fileInput.current?.click()}>
              <FileUp /> Choose a file
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => cameraInput.current?.click()}>
              <Camera /> Take a photo
            </Button>
          </div>
          {phase.kind === "done" && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-emerald-700">
              <CheckCircle2 className="size-4" /> {phase.items} line{phase.items === 1 ? "" : "s"} read. Sort them below.
            </p>
          )}
          {phase.kind === "error" && (
            <p role="alert" className="mt-3 flex items-center gap-1.5 text-sm text-red-700">
              <AlertCircle className="size-4" /> {phase.message}
            </p>
          )}
        </>
      )}
      <input ref={fileInput} type="file" accept=".pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={onPick} tabIndex={-1} />
      <input ref={cameraInput} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={onPick} tabIndex={-1} />
    </div>
  );
}
