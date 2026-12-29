"use client";
import { useEffect } from "react";
import { backend } from "@/lib/backend-browser";

/**
 * Links from sign-in emails (verify your email) come back to the home page
 * with amplifygen3_ markers in the address. Starting the sign-in client on
 * that page finishes the step and sends the visitor on to where they were
 * going, such as the sign-in page with a "verified" note.
 */
export function AuthLanding() {
  useEffect(() => {
    if (window.location.search.includes("amplifygen3_")) backend();
  }, []);
  return null;
}
