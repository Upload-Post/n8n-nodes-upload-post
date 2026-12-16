#!/usr/bin/env node
/**
 * Generates nodes/UploadPost/TikTokAds<Area>Operations.ts: the TikTok Ads routes
 * of every area (reporting, measurement, smart_plus, ...) as operations of one
 * resource per area ("TikTok Ad: Reporting", ...), built by TikTokAdsAreas.ts.
 *
 *   node scripts/gen-tiktok-ads-areas.mjs <dir with one <area>.json OpenAPI fragment per area>
 *
 * Operation values come from each operationId (`listTiktokAdsCatalogFeeds` ->
 * `listCatalogFeeds`). Routes that only take a multipart file, or answer only a
 * binary file, are left out (their JSON variants by URL / file_id stay).
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/gen-tiktok-ads-areas.mjs <fragments dir>");
  process.exit(2);
}
const AREAS = ["reporting", "measurement", "smart_plus", "ads_extras", "audiences", "catalogs", "commerce", "creative", "account", "business_center", "engagement"];
const PREFIX = "/uploadposts/ads/tiktok";
const READ_VERBS = new Set(["get", "list", "search", "estimate", "suggest", "recommend", "preview", "check", "download"]);
/** Leading object words dropped because the area already says them. */
const AREA_WORDS = {
  account: [["account"]],
  audiences: [["audiences"], ["audience"]],
  catalogs: [["catalogs"], ["catalog"]],
  business_center: [["business", "center"]],
  smart_plus: [["smart", "plus"]],
};
/** Keys Upload-Post reads itself (account choice, confirmation, retries). */
const UP_KEYS = new Set(["advertiser_id", "profile_username", "confirm", "idempotency_key"]);
const BINARY = /^(application\/(pdf|zip|octet-stream|vnd\.)|image\/)/;
const TEXT_DOWNLOAD = /^text\//;

const ACRONYMS = { gmv: "GMV", mmm: "MMM", cta: "CTA", html: "HTML", isps: "ISPs", os: "OS", vbo: "VBO", tiktok: "TikTok", crm: "CRM", url: "URL", unionpay: "UnionPay", rf: "RF" };
function titleWord(w) {
  return ACRONYMS[w] ?? w[0].toUpperCase() + w.slice(1);
}

function words(id) {
  return id.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").toLowerCase().split(" ");
}

function actionName(area, operationId) {
  const w = words(operationId);
  const verb = w[0];
  let obj = w.slice(1);
  if (obj[0] === "tiktok" && obj[1] === "ads") obj = obj.slice(2);
  for (const lead of AREA_WORDS[area] ?? []) {
    if (lead.every((x, i) => obj[i] === x)) {
      obj = obj.slice(lead.length);
      break;
    }
  }
  return [area, verb, ...obj].join("_");
}

function strip(text) {
  return String(text ?? "")
    .replace(/\*\*Not generally available yet\.\*\*[^\n]*\n*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const routes = [];
const names = new Set();
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  const area = basename(file, ".json");
  if (!AREAS.includes(area)) continue;
  const spec = JSON.parse(readFileSync(join(dir, file), "utf8"));
  for (const [rawPath, ops] of Object.entries(spec.paths ?? {})) {
    for (const [m, op] of Object.entries(ops)) {
      if (!op || typeof op !== "object" || !op.operationId) continue;
      const method = m.toUpperCase();
      const path = rawPath.replace(/^\/api/, "");
      if (!path.startsWith(PREFIX)) throw new Error(`unexpected path ${rawPath}`);
      const reqTypes = Object.keys(op.requestBody?.content ?? {});
      if (reqTypes.length && !reqTypes.includes("application/json")) continue; // multipart only
      const respTypes = new Set();
      for (const r of Object.values(op.responses ?? {})) for (const t of Object.keys(r.content ?? {})) respTypes.add(t);
      const okTypes = [...respTypes].filter((t) => t !== "application/json");
      if (method === "GET" && okTypes.length && okTypes.every((t) => BINARY.test(t)) && !/download_url/.test(op.description ?? "")) continue;
      const desc = strip(op.description);
      const name = actionName(area, op.operationId);
      if (names.has(name)) throw new Error(`duplicate action ${name}`);
      names.add(name);
      const verb = words(op.operationId)[0];
      const params = [];
      const required = [];
      for (const p of op.parameters ?? []) {
        if (!p.name || p.in === "header" || UP_KEYS.has(p.name)) continue;
        params.push(p.name);
        if (p.required) required.push(p.name);
      }
      const body = op.requestBody?.content?.["application/json"]?.schema;
      const props = body?.properties ?? {};
      for (const [k, v] of Object.entries(props)) {
        // The body's advertiser_id is TikTok's own field (a target) unless it only picks the account.
        if (UP_KEYS.has(k) && !(k === "advertiser_id" && !/^Connected TikTok ad account/.test(v?.description ?? ""))) continue;
        if (!params.includes(k)) params.push(k);
      }
      for (const k of body?.required ?? []) if (!UP_KEYS.has(k) && !required.includes(k)) required.push(k);
      const endpoint = (desc.match(/`((?:GET|POST) )?(\/[a-z0-9_]+(?:\/[a-z0-9_]+)*\/)`/) ?? [])[2];
      const doc = (desc.match(/https:\/\/business-api\.tiktok\.com\/portal\/docs\?id=\d+/) ?? [])[0];
      const flags = {};
      if (/confirm: true/.test(desc)) flags.confirm = true;
      if (/spend_ops_disabled/.test(desc)) flags.money = true;
      if (["create", "copy"].includes(verb) && /DISABLE|paused/.test(desc)) flags.paused = true;
      if ([...respTypes].some((t) => BINARY.test(t))) flags.binary = true;
      else if (TEXT_DOWNLOAD.test([...respTypes].find((t) => t !== "application/json") ?? "")) flags.file = true;
      const kind = method === "GET" || (method === "POST" && READ_VERBS.has(verb) && !flags.confirm && !flags.money) ? "read" : "write";
      const ow = words(op.operationId).filter((w, i) => !(i > 0 && (w === "tiktok" || w === "ads")));
      routes.push({ value: ow[0] + ow.slice(1).map((w) => w[0].toUpperCase() + w.slice(1)).join(""), title: ow.map(titleWord).join(" "), name, kind, area, method, path: path.slice(PREFIX.length), summary: op.summary ?? "", endpoint, required, params, flags, doc });
    }
  }
}


const q = (s) => JSON.stringify(s);
const pascal = (area) => area.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const here = dirname(fileURLToPath(import.meta.url));
const values = new Set();
for (const area of AREAS) {
  const mine = routes.filter((r) => r.area === area).sort((a, b) => a.title.localeCompare(b.title));
  const lines = mine.map((r) => {
    if (values.has(r.value)) throw new Error(`duplicate operation ${r.value}`);
    values.add(r.value);
    const parts = [`n: ${q(r.title)}`, `m: ${q(r.method)}`, `p: ${q(r.path)}`, `s: ${q(r.summary)}`];
    if (r.kind === "read" && r.method !== "GET") parts.push("read: true");
    if (r.endpoint) parts.push(`e: ${q(r.endpoint)}`);
    if (r.required.length) parts.push(`req: ${q(r.required)}`);
    const f = Object.keys(r.flags);
    if (f.length) parts.push(`f: ${q(f.join(","))}`);
    if (r.doc) parts.push(`d: ${q(r.doc.replace(/^.*id=/, ""))}`);
    return `\t${r.value}: { ${parts.join(", ")} },`;
  });
  const out = `// Generated by scripts/gen-tiktok-ads-areas.mjs from the API's TikTok Ads OpenAPI
// fragments. Do not edit by hand: regenerate. Fields: see TiktokAdsAreaRoute.

import type { TiktokAdsAreaRoute } from './TikTokAdsAreas';

export const tiktokAds${pascal(area)}Routes: Record<string, TiktokAdsAreaRoute> = {
${lines.join("\n")}
};
`;
  writeFileSync(join(here, "..", "nodes", "UploadPost", `TikTokAds${pascal(area)}Operations.ts`), out);
}
console.log(`${routes.length} operations in ${AREAS.length} areas`);
