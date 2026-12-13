/**
 * Shared compliance file: a read-only, expiring link for an inspector, an
 * insurer or a group's head office. Pure helpers, tested in tests/shares.test.ts.
 */

import { randomBytes } from "node:crypto";

import type { CheckResult, CheckStatus, Readiness } from "../readiness/evaluate.ts";

/** Durations offered, in days. The database refuses more than 31. */
export const SHARE_DAYS = [7, 14, 30] as const;
export type ShareDays = (typeof SHARE_DAYS)[number];

export const SHARE_TOKEN = /^[A-Za-z0-9_-]{32,64}$/;

/** 32 random bytes, URL-safe (43 characters). */
export function newShareToken(): string {
  return randomBytes(32).toString("base64url");
}

export function expiresAt(days: ShareDays, now: Date): string {
  return new Date(now.getTime() + days * 86_400_000).toISOString();
}

export type ShareState = "active" | "expired" | "revoked";

export function shareState(share: { expires_at: string; revoked_at: string | null }, now: Date): ShareState {
  if (share.revoked_at) return "revoked";
  return new Date(share.expires_at).getTime() > now.getTime() ? "active" : "expired";
}

/** Open points first, then points to confirm, then those in order; not-applicable points are left out. */
const ORDER: Record<CheckStatus, number> = { action: 0, unanswered: 1, met: 2, not_applicable: 3 };

export function sharedChecks(r: Readiness): CheckResult[] {
  return r.checks.filter((c) => c.status !== "not_applicable").sort((a, b) => ORDER[a.status] - ORDER[b.status]);
}

export type SharedSds = {
  id: string;
  product_name: string | null;
  manufacturer: string | null;
  revision_date: string | null;
  cas_numbers: string[];
};

/** Alphabetical SDS index, products without a name last. */
export function sdsIndex<T extends SharedSds>(docs: T[]): T[] {
  return [...docs].sort((a, b) => {
    if (!a.product_name) return 1;
    if (!b.product_name) return -1;
    return a.product_name.localeCompare(b.product_name, "en", { sensitivity: "base" });
  });
}

/**
 * The shared file never shows staff names: readiness details that name people
 * ("Ana needs initial training") read "Employee 2" instead. Numbered in a
 * stable order (by id) so the same person keeps the same number.
 */
export function anonymizeStaff<T extends { id: string; full_name: string }>(staff: T[], word: string): T[] {
  const order = [...staff].sort((a, b) => a.id.localeCompare(b.id)).map((s) => s.id);
  return staff.map((s) => ({ ...s, full_name: `${word} ${order.indexOf(s.id) + 1}` }));
}

/** French only for Canadian clinics, when the visitor's browser prefers French over English. */
export function shareLanguage(country: string, acceptLanguage: string | null): "en" | "fr" {
  if (country !== "CA" || !acceptLanguage) return "en";
  const first = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().slice(0, 2), q: q === undefined ? 1 : Number(q) || 0 };
    })
    .filter((x) => x.lang === "fr" || x.lang === "en")
    .sort((a, b) => b.q - a.q)[0];
  return first?.lang === "fr" ? "fr" : "en";
}

export const sharePath = (token: string) => `/share/${token}`;
