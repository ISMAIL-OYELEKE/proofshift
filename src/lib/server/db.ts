import "server-only";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

// service_role client: bypasses row level security. Server code only.
// Every query through it must filter by the signed-in user's id.
let admin: ReturnType<typeof createClient> | undefined;

export function db() {
  if (!admin) {
    const url = process.env.AMPLIFY_BACKEND_URL;
    if (!url) throw new Error("AMPLIFY_BACKEND_URL is not set. Run the app with `aws amplifygen3 local run`.");
    admin = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() });
  }
  return admin;
}
