/**
 * File hand-in rules, shared by the browser and the server.
 * Any file type can be uploaded and is kept as proof. The AI grades the ones
 * it can read: images, documents (PDF, Word, Excel) and text-based files
 * such as CSV, Terraform, YAML, SQL or code. Other formats (Figma, PSD, PPTX,
 * zip...) need a readable export alongside, such as a PDF or a screenshot.
 */
export const MAX_FILES = 3;
export const MAX_TOTAL_BYTES = 3 * 1024 * 1024;

export type FileKind = "image" | "document" | "text" | "other";

/** What a submission stores about each file (bytes are kept separately). */
export type FileMeta = { id: string; name: string; mediaType: string; size: number; sha256: string; kind: FileKind };

const IMAGE_TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp" };
const DOCUMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
const TEXT_EXTENSIONS = new Set(
  (
    "txt md markdown csv tsv json jsonl yaml yml toml ini cfg conf env xml html htm css scss " +
    "tf tfvars hcl sql py ipynb js mjs cjs ts tsx jsx java kt go rs rb php cs c h cpp hpp swift scala r " +
    "sh bash zsh ps1 bat dockerfile makefile gradle properties log graphql proto vue svelte"
  ).split(" "),
);

export function extensionOf(name: string) {
  const lower = name.toLowerCase();
  const base = lower.split("/").pop() ?? lower;
  if (base === "dockerfile" || base === "makefile") return base;
  const dot = base.lastIndexOf(".");
  return dot === -1 ? "" : base.slice(dot + 1);
}

export function classifyFile(name: string, browserType: string): { kind: FileKind; mediaType: string } {
  const ext = extensionOf(name);
  if (IMAGE_TYPES[ext]) return { kind: "image", mediaType: IMAGE_TYPES[ext] };
  if (DOCUMENT_TYPES[ext]) return { kind: "document", mediaType: DOCUMENT_TYPES[ext] };
  if (TEXT_EXTENSIONS.has(ext) || browserType.startsWith("text/")) return { kind: "text", mediaType: "text/plain" };
  return { kind: "other", mediaType: browserType || "application/octet-stream" };
}

export const isGradable = (kind: FileKind) => kind !== "other";

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Media types a browser may display inline; everything else downloads. */
export const INLINE_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"]);
