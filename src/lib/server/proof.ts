import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Stable JSON: keys sorted, so the same snapshot always hashes the same. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function verificationCode(snapshot: unknown) {
  return createHash("sha256").update(canonical(snapshot)).digest("hex").slice(0, 16).toUpperCase();
}

export function newSlug(jobTitle: string) {
  const base = jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) || "proof";
  return `${base}-${randomBytes(4).toString("hex")}`;
}

export function formatCode(code: string) {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}
