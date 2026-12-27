import "server-only";
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

// BEDROCK_REGION and BEDROCK_MODEL_ID come from the Amplify Bedrock integration.
// AI_MODEL_ID lets dev use a cheaper model without code changes.
const bedrock = createAmazonBedrock({
  region: process.env.BEDROCK_REGION ?? process.env.AWS_REGION ?? "eu-west-1",
  credentialProvider: fromNodeProviderChain(),
});

export const MODEL_ID = process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID ?? "eu.anthropic.claude-haiku-4-5-20251001-v1:0";

export const model = bedrock(MODEL_ID);
