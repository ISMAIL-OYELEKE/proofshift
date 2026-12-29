"use client";
import { useState } from "react";

/** Copies the email addresses of the best finished candidates, so the employer can write to them from their own mail. */
export function CopyEmails({ emails }: { emails: string[] }) {
  const [copied, setCopied] = useState<number | null>(null);
  if (emails.length === 0) return null;
  const sizes = [5, 10].filter((n) => n < emails.length);
  const options: [string, number][] = [...sizes.map((n): [string, number] => [`Top ${n}`, n]), [emails.length === 1 ? "Copy email" : `All ${emails.length}`, emails.length]];

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
      {emails.length > 1 && <span>Copy the emails of finished candidates, best first:</span>}
      {options.map(([label, n]) => (
        <button
          key={label}
          type="button"
          className="font-semibold text-brand-700 underline underline-offset-4"
          onClick={async () => {
            await navigator.clipboard.writeText(emails.slice(0, n).join(", "));
            setCopied(n);
            setTimeout(() => setCopied(null), 2000);
          }}
        >
          {copied === n ? "Copied" : label}
        </button>
      ))}
    </p>
  );
}
