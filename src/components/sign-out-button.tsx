"use client";
import { useState } from "react";
import { backend } from "@/lib/backend-browser";

export function SignOutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        // Say so at once: the server takes a moment to end the session.
        setBusy(true);
        await backend().auth.signOut().catch(() => null);
        // One full load of the home page, signed out.
        window.location.assign("/");
      }}
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
