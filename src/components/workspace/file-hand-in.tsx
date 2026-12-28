"use client";
import { useRef } from "react";
import { MAX_FILES, MAX_TOTAL_BYTES, classifyFile, formatBytes, isGradable, type FileMeta } from "@/lib/files";

/** Big photos and screenshots are shrunk in the browser so uploads stay fast on mobile data. */
export async function shrinkImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 700 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function FilePicker({ files, onAdd, onRemove }: { files: File[]; onAdd: (files: File[]) => void; onRemove: (index: number) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const total = files.reduce((n, f) => n + f.size, 0);
  const unreadable = files.filter((f) => !isGradable(classifyFile(f.name, f.type).kind));
  return (
    <div className="mt-3 rounded-lg border border-dashed border-slate-300 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Did the work in a real tool? Attach it: screenshots, PDF, Word, Excel, CSV or code files. Up to {MAX_FILES} files, {formatBytes(MAX_TOTAL_BYTES)} in total.
        </p>
        <button
          type="button"
          disabled={files.length >= MAX_FILES}
          onClick={() => input.current?.click()}
          className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-slate-300 hover:ring-slate-400 disabled:opacity-50"
        >
          Attach files
        </button>
        <input
          ref={input}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []).slice(0, MAX_FILES - files.length);
            e.target.value = "";
            if (picked.length) onAdd(picked);
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="mt-2 space-y-1">
          {files.map((f, i) => {
            const { kind } = classifyFile(f.name, f.type);
            return (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1 text-xs">
                <span className="truncate">
                  {f.name} <span className="text-slate-500">· {formatBytes(f.size)}</span>
                  {!isGradable(kind) && <span className="text-amber-700"> · kept as proof, not reviewed</span>}
                </span>
                <button type="button" onClick={() => onRemove(i)} className="shrink-0 text-slate-500 hover:text-rose-600" aria-label={`Remove ${f.name}`}>
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {unreadable.length > 0 && (
        <p className="mt-2 text-xs text-amber-700">
          Your manager can&apos;t open {unreadable.map((f) => f.name).join(", ")}. Also attach a PDF or screenshot export (PowerPoint and Canva: File, then Download as PDF).
        </p>
      )}
      {total > MAX_TOTAL_BYTES && <p className="mt-2 text-xs text-rose-700">That&apos;s {formatBytes(total)}. Remove a file or use smaller exports.</p>}
    </div>
  );
}

type ListedFile = Pick<FileMeta, "id" | "name" | "mediaType" | "size">;

/** baseHref + "/" + file id serves the file (a string, so server pages can render this too). */
export function FileList({ files, baseHref }: { files: ListedFile[]; baseHref: string }) {
  const href = (f: ListedFile) => `${baseHref}/${f.id}`;
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {files.map((f) => (
        <li key={f.id}>
          <a href={href(f)} target="_blank" rel="noreferrer" className="block rounded-lg p-2 ring-1 ring-slate-200 hover:ring-slate-400">
            {f.mediaType.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={href(f)} alt={f.name} className="mb-2 max-h-48 w-full rounded object-contain" />
            ) : null}
            <span className="block truncate text-xs font-medium">{f.name}</span>
            <span className="text-xs text-slate-500">{formatBytes(f.size)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
