import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";

/** Stable JSON: keys sorted, so the same snapshot always hashes the same. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

const plainCode = (snapshot: unknown) => createHash("sha256").update(canonical(snapshot)).digest("hex").slice(0, 16).toUpperCase();
const signedCode = (snapshot: unknown, secret: string) => createHmac("sha256", secret).update(canonical(snapshot)).digest("hex").slice(0, 16).toUpperCase();

/**
 * The code printed on a proof. With PROOF_SIGNING_SECRET set it is signed with
 * that key, which only the server knows, so nobody who can edit a stored
 * record can work out a matching code. Without the secret it is a plain
 * fingerprint, which still catches accidental changes.
 */
export function verificationCode(snapshot: unknown) {
  const secret = process.env.PROOF_SIGNING_SECRET;
  return secret ? signedCode(snapshot, secret) : plainCode(snapshot);
}

/** True when the stored code still matches the record. Proofs issued before signing was turned on keep working. */
export function codeMatches(snapshot: unknown, code: string) {
  const secret = process.env.PROOF_SIGNING_SECRET;
  return (!!secret && signedCode(snapshot, secret) === code) || plainCode(snapshot) === code;
}

export function newSlug(jobTitle: string) {
  const base = jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40) || "proof";
  return `${base}-${randomBytes(4).toString("hex")}`;
}

export function formatCode(code: string) {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}
