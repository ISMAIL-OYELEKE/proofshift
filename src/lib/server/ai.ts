import "server-only";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { mockModel } from "./mock-model";

// BEDROCK_REGION and BEDROCK_MODEL_ID come from the Amplify Bedrock integration.
// AI_MODEL_ID lets dev use a cheaper model without code changes.
const bedrock = createAmazonBedrock({
  region: process.env.BEDROCK_REGION ?? process.env.AWS_REGION ?? "eu-west-1",
  credentialProvider: fromNodeProviderChain(),
});

export const MODEL_ID = process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID ?? "eu.anthropic.claude-haiku-4-5-20251001-v1:0";

// AI_MOCK=1 switches to test mode: sample answers, no Bedrock calls.
export const TEST_MODE = process.env.AI_MOCK === "1";

export const model = TEST_MODE ? mockModel : bedrock(MODEL_ID);

// Bedrock throttling (quota or rate limit) is not the user's fault: say so plainly.
function isThrottled(err: unknown): boolean {
  const seen = new Set<unknown>();
  let e: unknown = err;
  while (e && typeof e === "object" && !seen.has(e)) {
    seen.add(e);
    const o = e as { statusCode?: number; name?: string; message?: string; lastError?: unknown; cause?: unknown };
    if (o.statusCode === 429 || /Throttling|Too many tokens|rate limit/i.test(`${o.name} ${o.message}`)) return true;
    e = o.lastError ?? o.cause;
  }
  return false;
}

export function aiErrorResponse(err: unknown, fallback: string) {
  if (isThrottled(err)) {
    return Response.json(
      { error: "Our AI is very busy right now. Nothing you did caused this: please try again in a few minutes." },
      { status: 503 },
    );
  }
  return Response.json({ error: fallback }, { status: 502 });
}
