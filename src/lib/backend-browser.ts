"use client";
import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

/**
 * Browser client for sign-up, sign-in and sign-out.
 * sessionStore 'cookie' keeps the session in a cookie on our own host, so server
 * routes can read who is signed in (a deployed backend lives on another host).
 */
export function backend() {
  if (!client) {
    client = createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!, {
      auth: { sessionStore: "cookie" },
    });
  }
  return client;
}
