import "server-only";
import { INLINE_TYPES } from "@/lib/files";
import type { StoredFile } from "./data";

/** Serve a stored hand-in file safely: only images and PDFs open in the browser; everything else downloads. */
export function fileResponse(file: StoredFile) {
  const inline = INLINE_TYPES.has(file.media_type);
  const ascii = file.name.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return new Response(Buffer.from(file.data, "base64"), {
    headers: {
      "content-type": inline ? file.media_type : "application/octet-stream",
      "content-disposition": `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "x-content-type-options": "nosniff",
      "cache-control": "private, max-age=3600",
    },
  });
}
