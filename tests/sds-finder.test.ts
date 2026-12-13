import { test } from "node:test";
import assert from "node:assert/strict";

import { isNewerRevision, lastJsonObject, parseFinderReply } from "../src/features/sds/finder/parse.ts";
import { isPublicIp, looksLikePdf, safeHttpsUrl, sameUrl } from "../src/features/sds/finder/url-safety.ts";
import { sdsFinderHref } from "../src/features/orders/match.ts";

test("only globally routable addresses are public", () => {
  for (const ip of ["8.8.8.8", "151.101.1.69", "2606:4700::6810:84e5", "2a00:1450:4007:80e::200e"]) {
    assert.equal(isPublicIp(ip), true, ip);
  }
  for (const ip of [
    "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0",
    "192.0.2.1", "198.18.0.1", "203.0.113.9", "224.0.0.1", "255.255.255.255",
    "::", "::1", "fc00::1", "fd12:3456::1", "fe80::1", "ff02::1", "2001:db8::1",
    "::ffff:127.0.0.1", "::ffff:10.0.0.1", "::ffff:7f00:1", "64:ff9b::a9fe:a9fe", "2002:c0a8:0101::1",
    "not-an-ip", "",
  ]) {
    assert.equal(isPublicIp(ip), false, ip);
  }
  assert.equal(isPublicIp("::ffff:8.8.8.8"), true);
});

test("download URLs: https on 443 to a public name or address only", () => {
  assert.equal(safeHttpsUrl("https://www.metrex.com/sds/CaviCide.pdf#page=2")?.toString(), "https://www.metrex.com/sds/CaviCide.pdf");
  assert.ok(safeHttpsUrl("https://www.henryschein.com:443/a.pdf"));
  for (const bad of [
    "http://www.metrex.com/a.pdf",
    "ftp://example.org/a.pdf",
    "https://user:pw@metrex.com/a.pdf",
    "https://metrex.com:8443/a.pdf",
    "https://localhost/a.pdf",
    "https://intranet/a.pdf",
    "https://printer.local/a.pdf",
    "https://127.0.0.1/a.pdf",
    "https://[::1]/a.pdf",
    "https://169.254.169.254/latest/meta-data",
    "javascript:alert(1)",
    "not a url",
    `https://metrex.com/${"a".repeat(2100)}`,
  ]) {
    assert.equal(safeHttpsUrl(bad), null, bad);
  }
});

test("a PDF is recognized by its header, not by its name", () => {
  assert.equal(looksLikePdf(Buffer.from("%PDF-1.7\n%âãÏÓ\n")), true);
  assert.equal(looksLikePdf(Buffer.concat([Buffer.from("\n\n"), Buffer.from("%PDF-1.4")])), true);
  assert.equal(looksLikePdf(Buffer.from("<!doctype html><html>")), false);
  assert.equal(looksLikePdf(Buffer.alloc(0)), false);
});

test("sameUrl ignores the fragment and a trailing slash, not the path or query", () => {
  assert.equal(sameUrl("https://a.com/x.pdf#p=1", "https://A.com/x.pdf"), true);
  assert.equal(sameUrl("https://a.com/docs/", "https://a.com/docs"), true);
  assert.equal(sameUrl("https://a.com/x.pdf?id=1", "https://a.com/x.pdf?id=2"), false);
  assert.equal(sameUrl("https://a.com/x.pdf", "https://b.com/x.pdf"), false);
});

const reply = (candidates: unknown[]) =>
  `I searched Metrex's site and opened the PDF.\n\n\`\`\`json\n${JSON.stringify({ candidates })}\n\`\`\``;

test("finder reply: only URLs the search opened are kept", () => {
  const text = reply([
    { url: "https://www.metrex.com/sds/cavicide.pdf", product_name: "CaviCide", manufacturer: "Metrex", source: "manufacturer", revision_date: "2024-05-01" },
    { url: "https://made-up.example.org/cavicide.pdf", source: "manufacturer" },
  ]);
  const found = parseFinderReply(text, ["https://www.metrex.com/sds/cavicide.pdf"]);
  assert.equal(found.length, 1);
  assert.equal(found[0].url, "https://www.metrex.com/sds/cavicide.pdf");
  assert.equal(found[0].revision_date, "2024-05-01");
  assert.equal(found[0].source, "manufacturer");
});

test("finder reply: unsafe, duplicate and malformed candidates are dropped; manufacturer first", () => {
  const opened = ["http://insecure.com/a.pdf", "https://dist.com/a.pdf", "https://maker.com/a.pdf", "https://10.0.0.5/a.pdf"];
  const text = reply([
    { url: "http://insecure.com/a.pdf", source: "manufacturer" },
    { url: "https://10.0.0.5/a.pdf", source: "manufacturer" },
    { url: "https://dist.com/a.pdf", source: "distributor", revision_date: "2024-02-30" },
    { url: "https://dist.com/a.pdf#again", source: "distributor" },
    { nope: true },
    { url: "https://maker.com/a.pdf", source: "weird-value" },
  ]);
  const found = parseFinderReply(text, opened);
  assert.deepEqual(found.map((f) => f.url), ["https://dist.com/a.pdf", "https://maker.com/a.pdf"]);
  assert.equal(found[0].revision_date, null, "an impossible date is dropped");
  assert.equal(found[1].source, "other", "an unknown source becomes other");
});

test("finder reply: no JSON, or an empty list, gives nothing", () => {
  assert.deepEqual(parseFinderReply("I could not confirm a PDF.", ["https://a.com/x.pdf"]), []);
  assert.deepEqual(parseFinderReply(reply([]), []), []);
  assert.deepEqual(parseFinderReply('Result: {"candidates":[{"url":"https://a.com/x.pdf"}]}', ["https://a.com/x.pdf"]).length, 1);
});

test("lastJsonObject takes the final object", () => {
  assert.deepEqual(lastJsonObject('first {"a":1} then {"b":2}'), { b: 2 });
  assert.equal(lastJsonObject("no json here"), null);
});

test("a newer revision needs two real dates, the found one later", () => {
  assert.equal(isNewerRevision("2021-03-01", "2024-06-15"), true);
  assert.equal(isNewerRevision("2024-06-15", "2024-06-15"), false);
  assert.equal(isNewerRevision("2024-06-15", "2021-03-01"), false);
  assert.equal(isNewerRevision(null, "2024-06-15"), false);
  assert.equal(isNewerRevision("2021-03-01", null), false);
  assert.equal(isNewerRevision("2021-03-01", "2024-13-01"), false);
});

test("orders link to the finder prefilled with the product and maker", () => {
  const href = sdsFinderHref("/dashboard/sds/scan", { product_name: "CaviCide 24 oz", description: "CaviCide 24oz bottle", manufacturer: "Metrex" });
  assert.equal(href, "/dashboard/sds/scan?find=CaviCide+24+oz&maker=Metrex#sds-finder-title");
});
