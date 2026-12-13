import assert from "node:assert/strict";
import test from "node:test";

import { customerEmails, dailyReport, type Activity } from "../src/lib/owner-events.ts";

const sub = (id: string, status: string) => ({ clinic_id: id, clinic: `Clinic ${id}`, country: "US", state: "TX", practice_type: "oral_surgery", status, plan: "pro", cycle: "monthly" });
const activity = (subs: ReturnType<typeof sub>[]): Activity => ({ signups_24h: 2, users_total: 5, clinics_24h: 1, clinics_total: 4, subscriptions: subs });

test("a new trial and a new paying customer are announced once each", () => {
  const a = activity([sub("a", "trialing")]);
  assert.deepEqual(customerEmails(a, new Set()).map((e) => e.key), ["sub:a:trial"]);
  assert.deepEqual(customerEmails(a, new Set(["sub:a:trial"])), []);
  // The trial converts: the first paying customer comes with the auto-reload reminder.
  const b = activity([sub("a", "active")]);
  const emails = customerEmails(b, new Set(["sub:a:trial"]));
  assert.deepEqual(emails.map((e) => e.key), ["first-paying", "sub:a:paying"]);
  assert.match(emails[0].body, /auto-reload/);
  assert.match(emails[1].body, /oral surgery, TX, US/);
  assert.deepEqual(customerEmails(b, new Set(["first-paying", "sub:a:paying"])), []);
});

test("a burst of customers is capped per run", () => {
  const many = activity(Array.from({ length: 30 }, (_, i) => sub(String(i), "trialing")));
  assert.equal(customerEmails(many, new Set(), 10).length, 10);
});

test("the daily report counts sign-ups, customers and AI spend", () => {
  const r = dailyReport(activity([sub("a", "active"), sub("b", "trialing")]), [{ feature: "scanner", month: 3.5, day: 0.5, calls: 12 }], 50, "2026-12-13");
  assert.equal(r.key, "report:2026-12-13");
  assert.match(r.subject, /2 sign-ups, 1 paying, 1 in trial/);
  assert.match(r.body, /\$0\.50 in 24 h, \$3\.50 this month of a \$50\.00 budget/);
});
