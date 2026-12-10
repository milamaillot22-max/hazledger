/**
 * Deletes a closed clinic account and everything it holds, as promised in the
 * Terms and the Privacy Policy (deletion within 30 days of the request) and in
 * the privacy impact assessment (measure A5). Procedure: docs/vie-privee/suppression-de-compte.md.
 *
 * Dry run (default) prints what would be deleted and changes nothing:
 *   node --env-file=.env.local scripts/delete-clinic.ts <clinic-id>
 * Deletion, which cannot be undone, requires the clinic's exact name:
 *   node --env-file=.env.local scripts/delete-clinic.ts <clinic-id> --confirm "<clinic name>"
 *
 * Kept on purpose: invoices and payment records at Stripe (tax and accounting
 * obligations). Members who belong to another clinic keep their sign-in.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "sds-files";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tables that point at staff_members with ON DELETE RESTRICT: emptied before the clinic row. */
const BEFORE_CLINIC = ["training_records", "bbp_training_attendees"] as const;

/** Every table holding a clinic_id, for the dry-run inventory. */
const CLINIC_TABLES = [
  "clinic_members",
  "clinic_billing",
  "staff_members",
  "training_records",
  "training_modules",
  "training_assignments",
  "sds_documents",
  "work_areas",
  "sds_work_areas",
  "supply_orders",
  "supply_order_items",
  "readiness_answers",
  "readiness_snapshots",
  "digest_sends",
  "bbp_programs",
  "bbp_hbv_status",
  "bbp_sharps_injuries",
  "bbp_training_sessions",
  "bbp_training_attendees",
  "bbp_device_reviews",
] as const;

/** Every file path under `prefix`, walking sub-folders. */
async function listFiles(admin: SupabaseClient, prefix: string): Promise<string[]> {
  const files: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await admin.storage.from(BUCKET).list(prefix, { limit: 100, offset });
    if (error) throw new Error(`Listing ${prefix}: ${error.message}`);
    for (const entry of data) {
      const path = `${prefix}/${entry.name}`;
      // Folders come back without an id.
      if (entry.id) files.push(path);
      else files.push(...(await listFiles(admin, path)));
    }
    if (data.length < 100) return files;
  }
}

async function main() {
  const [clinicId, flag, confirmName] = process.argv.slice(2);
  if (!clinicId || !UUID.test(clinicId)) throw new Error("Usage: delete-clinic.ts <clinic-id> [--confirm \"<clinic name>\"]");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  const admin = createClient(url, key, { auth: { persistSession: false } });

  const { data: clinic, error } = await admin.from("clinics").select("id, name").eq("id", clinicId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!clinic) throw new Error(`No clinic ${clinicId}.`);

  const { data: members, error: membersError } = await admin.from("clinic_members").select("user_id").eq("clinic_id", clinicId);
  if (membersError) throw new Error(membersError.message);
  const files = await listFiles(admin, clinicId);

  console.log(`Clinic: ${clinic.name} (${clinic.id})`);
  for (const table of CLINIC_TABLES) {
    const { count, error: countError } = await admin.from(table).select("*", { count: "exact", head: true }).eq("clinic_id", clinicId);
    if (countError) throw new Error(`${table}: ${countError.message}`);
    console.log(`  ${table}: ${count ?? 0}`);
  }
  console.log(`  files: ${files.length}`);
  console.log(`  members: ${members.length}`);

  if (flag !== "--confirm") {
    console.log("\nDry run: nothing was deleted.");
    return;
  }
  if (confirmName !== clinic.name) throw new Error("The name after --confirm does not match the clinic's name. Nothing was deleted.");

  // 1. Files: SDS sources, label photos, order documents.
  for (let i = 0; i < files.length; i += 100) {
    const { error: removeError } = await admin.storage.from(BUCKET).remove(files.slice(i, i + 100));
    if (removeError) throw new Error(`Removing files: ${removeError.message}`);
  }
  // 2. Rows: tables that block staff deletion first, then the clinic, which cascades to the rest.
  for (const table of BEFORE_CLINIC) {
    const { error: deleteError } = await admin.from(table).delete().eq("clinic_id", clinicId);
    if (deleteError) throw new Error(`${table}: ${deleteError.message}`);
  }
  const { error: clinicError } = await admin.from("clinics").delete().eq("id", clinicId);
  if (clinicError) throw new Error(`clinics: ${clinicError.message}`);
  for (const table of CLINIC_TABLES) {
    const { count } = await admin.from(table).select("*", { count: "exact", head: true }).eq("clinic_id", clinicId);
    if (count) throw new Error(`${table} still holds ${count} rows for this clinic.`);
  }
  if ((await listFiles(admin, clinicId)).length) throw new Error("Some files remain in storage.");

  // 3. Sign-ins of members who belong to no other clinic.
  let removedUsers = 0;
  for (const { user_id } of members) {
    const { count } = await admin.from("clinic_members").select("*", { count: "exact", head: true }).eq("user_id", user_id);
    if (count) continue;
    const { error: userError } = await admin.auth.admin.deleteUser(user_id);
    if (userError) throw new Error(`Deleting a member's sign-in: ${userError.message}`);
    removedUsers++;
  }

  const today = new Date().toISOString().slice(0, 10);
  console.log(`\nDeleted. Register entry: ${today} | clinic ${clinicId} | ${files.length} files | ${removedUsers} sign-ins removed`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
