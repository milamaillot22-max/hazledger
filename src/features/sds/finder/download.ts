import "server-only";

import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request } from "node:https";
import type { LookupFunction } from "node:net";

import { MAX_UPLOAD_BYTES } from "@/features/sds/schema";

import { isPublicIp, looksLikePdf, safeHttpsUrl } from "./url-safety";

export class DownloadError extends Error {
  readonly code: "blocked" | "not_pdf" | "too_large" | "http" | "network";
  constructor(message: string, code: DownloadError["code"]) {
    super(message);
    this.name = "DownloadError";
    this.code = code;
  }
}

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 20_000;

/**
 * Resolves the host and refuses any private or reserved address. Used as the
 * socket's own lookup, so the address that is checked is the one connected to
 * (no gap for DNS rebinding between a check and the request).
 */
const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 0);
    const list = addresses as unknown as LookupAddress[];
    if (list.length === 0 || list.some((a) => !isPublicIp(a.address))) {
      return callback(Object.assign(new Error("blocked address"), { code: "EBLOCKED" }), "", 0);
    }
    if ((options as { all?: boolean }).all) {
      return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    }
    callback(null, list[0].address, list[0].family);
  });
};

function getOnce(url: URL): Promise<{ status: number; location?: string; body?: Buffer }> {
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: "GET",
        lookup: publicOnlyLookup,
        timeout: TIMEOUT_MS,
        headers: { "user-agent": "HazLedger-SDS-Finder/1.0", accept: "application/pdf,*/*;q=0.5" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location });
        }
        if (status !== 200) {
          res.resume();
          return resolve({ status });
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > MAX_UPLOAD_BYTES) {
          res.destroy();
          return reject(new DownloadError("The file is larger than 20 MB.", "too_large"));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        let checked = false;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_UPLOAD_BYTES) {
            res.destroy();
            return reject(new DownloadError("The file is larger than 20 MB.", "too_large"));
          }
          chunks.push(chunk);
          if (!checked && size >= 1024) {
            checked = true;
            if (!looksLikePdf(Buffer.concat(chunks))) {
              res.destroy();
              return reject(new DownloadError("This link is not a PDF.", "not_pdf"));
            }
          }
        });
        res.on("end", () => resolve({ status, body: Buffer.concat(chunks) }));
        res.on("error", (e) => reject(new DownloadError(e.message, "network")));
      }
    );
    req.on("timeout", () => req.destroy(new DownloadError("The download timed out.", "network")));
    req.on("error", (e) => {
      if (e instanceof DownloadError) return reject(e);
      const blocked = (e as { code?: string }).code === "EBLOCKED";
      reject(new DownloadError(blocked ? "This address is not allowed." : e.message, blocked ? "blocked" : "network"));
    });
    req.end();
  });
}

/** Downloads a public PDF (HTTPS only, ≤ 20 MB, at most 3 redirects, each one re-checked). */
export async function downloadPdf(raw: string): Promise<{ bytes: Buffer; url: string }> {
  let url = safeHttpsUrl(raw);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!url) throw new DownloadError("This address is not allowed.", "blocked");
    const res = await getOnce(url);
    if (res.location !== undefined) {
      let next: string;
      try {
        next = new URL(res.location, url).toString();
      } catch {
        throw new DownloadError("Bad redirect.", "http");
      }
      url = safeHttpsUrl(next);
      continue;
    }
    if (!res.body) throw new DownloadError(`The server answered ${res.status}.`, "http");
    if (res.body.length === 0 || !looksLikePdf(res.body)) throw new DownloadError("This link is not a PDF.", "not_pdf");
    return { bytes: res.body, url: url.toString() };
  }
  throw new DownloadError("Too many redirects.", "http");
}
