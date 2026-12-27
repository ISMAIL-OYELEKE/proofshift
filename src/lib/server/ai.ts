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
