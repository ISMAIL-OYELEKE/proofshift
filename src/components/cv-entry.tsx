"use client";
import { useState, useSyncExternalStore } from "react";
import { Button, Card } from "./ui";

/**
 * Shown only to the owner of a proof: the simulated job written up as a CV
 * entry they can copy. The link line uses the address the page is open on.
 */
export function CvEntry({ text, path }: { text: string; path: string }) {
  const [copied, setCopied] = useState(false);
  // The address is only known in the browser; the server renders a placeholder.
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const withLink = (origin: string) => text.replace("{proof}", `${origin}${path}`);
  const [title, sub, ...rest] = withLink("").split("\n");
  const bullets = rest.slice(0, -1);
  return (
    <Card className="mt-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Your CV entry</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">You passed, so here is this work written up for your CV. It says clearly that the job was a simulation, and the link lets an employer check every line. Only you see this box.</p>
        </div>
        <Button
          variant="dark"
          className="whitespace-nowrap"
          onClick={async () => {
            await navigator.clipboard.writeText(withLink(window.location.origin));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Copied" : "Copy CV entry"}
        </Button>
      </div>
      <div className="mt-4 rounded-2xl bg-slate-100 p-5 text-sm leading-6">
        <p className="font-semibold">{title}</p>
        <p className="text-slate-600">{sub}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {bullets.map((b) => (
            <li key={b}>{b.replace(/^- /, "")}</li>
          ))}
        </ul>
        <p className="mt-2 break-all text-slate-600">Verified proof of work: {origin ? `${origin}${path}` : "the link to this page"}</p>
      </div>
    </Card>
  );
}
