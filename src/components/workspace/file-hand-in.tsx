"use client";
import { useRef, useState } from "react";
import { cx } from "../ui";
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
  const [over, setOver] = useState(false);
  const total = files.reduce((n, f) => n + f.size, 0);
  const readable = (f: File) => isGradable(classifyFile(f.name, f.type).kind);
  const unreadable = files.filter((f) => !readable(f));
  // Once a file the manager can open is attached, the others are simply kept.
  const needsExport = unreadable.length > 0 && !files.some(readable);
  const full = files.length >= MAX_FILES;
  const add = (list: FileList | File[] | null | undefined) => {
    const picked = Array.from(list ?? []).slice(0, MAX_FILES - files.length);
    if (picked.length) onAdd(picked);
  };
  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setOver(false);
        add(e.dataTransfer.files);
      }}
      className={cx("mt-3 rounded-2xl border border-dashed p-4 transition", over && !full ? "scale-[1.01] border-brand-500 bg-brand-50" : "border-slate-300")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          {over && !full
            ? "Drop your files here."
            : `Did the work in a real tool? Drag files here, paste a screenshot, or attach: screenshots, PDF, Word, Excel, CSV or code files. Up to ${MAX_FILES} files, ${formatBytes(MAX_TOTAL_BYTES)} in total.`}
        </p>
        <button
          type="button"
          disabled={full}
          onClick={() => input.current?.click()}
          className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-night-2 disabled:opacity-50"
        >
          Attach files
        </button>
        <input
          ref={input}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="mt-2 space-y-1">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="pop flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs">
              <span className="truncate">
                {f.name} <span className="text-slate-500">· {formatBytes(f.size)}</span>
                {!readable(f) && <span className={needsExport ? "text-amber-700" : "text-slate-500"}> · kept on your proof page</span>}
              </span>
              <button type="button" onClick={() => onRemove(i)} className="shrink-0 text-slate-500 hover:text-rose-600" aria-label={`Remove ${f.name}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {needsExport && (
        <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <span className="font-semibold">One more step.</span> Keep {unreadable.length === 1 ? "this file" : "these files"}: {unreadable.length === 1 ? "it goes" : "they go"} on your proof page. But your manager can&apos;t open{" "}
          {unreadable.map((f) => f.name).join(", ")}, so also attach a PDF or screenshot of it to be reviewed (in PowerPoint or Canva: File, then Download as PDF).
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
          <a href={href(f)} target="_blank" rel="noreferrer" className="lift block rounded-2xl p-3 ring-1 ring-slate-200 hover:ring-slate-400">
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
