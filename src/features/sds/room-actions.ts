"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireClinic } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export type RoomState = { status: "idle" | "ok" | "error"; message?: string };

async function requireEditor() {
  const ctx = await requireClinic();
  if (ctx.clinic.role !== "owner" && ctx.clinic.role !== "admin") {
    throw new Error("Only clinic owners and admins can change the room map.");
  }
  return ctx;
}

const name = z.string().trim().min(2, "Enter a room name (2 characters or more).").max(60);

export async function addWorkArea(_prev: RoomState, formData: FormData): Promise<RoomState> {
  const { user, clinic } = await requireEditor();
  const parsed = name.safeParse(formData.get("name"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.from("work_areas").insert({ clinic_id: clinic.id, name: parsed.data, created_by: user.id });
  if (error) return { status: "error", message: error.code === "23505" ? "This room already exists." : "We couldn't add this room." };
  refresh();
  return { status: "ok", message: `${parsed.data} added.` };
}

export async function removeWorkArea(input: { areaId: string }) {
  const { clinic } = await requireEditor();
  const { areaId } = z.object({ areaId: z.uuid() }).parse(input);
  const supabase = await createClient();
  await supabase.from("work_areas").delete().eq("id", areaId).eq("clinic_id", clinic.id);
  refresh();
}

export async function setProductRoom(input: { sdsId: string; areaId: string; on: boolean }): Promise<RoomState> {
  const { clinic } = await requireEditor();
  const v = z.object({ sdsId: z.uuid(), areaId: z.uuid(), on: z.boolean() }).parse(input);
  const supabase = await createClient();
  const { error } = v.on
    ? await supabase.from("sds_work_areas").upsert({ sds_id: v.sdsId, area_id: v.areaId, clinic_id: clinic.id }, { ignoreDuplicates: true })
    : await supabase.from("sds_work_areas").delete().eq("sds_id", v.sdsId).eq("area_id", v.areaId).eq("clinic_id", clinic.id);
  if (error) return { status: "error", message: "We couldn't save this. Please try again." };
  refresh();
  return { status: "ok" };
}
