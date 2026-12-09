/**
 * Signed unsubscribe links: no login needed, and nobody can unsubscribe
 * someone else (HMAC-SHA256 over clinic + user with DIGEST_SIGNING_SECRET).
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export function signUnsubscribe(secret: string, clinicId: string, userId: string) {
  return createHmac("sha256", secret).update(`digest-unsubscribe:${clinicId}:${userId}`).digest("base64url");
}

export function verifyUnsubscribe(secret: string, clinicId: string, userId: string, token: string) {
  const expected = Buffer.from(signUnsubscribe(secret, clinicId, userId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeQuery(secret: string, clinicId: string, userId: string) {
  return new URLSearchParams({ c: clinicId, u: userId, t: signUnsubscribe(secret, clinicId, userId) }).toString();
}
