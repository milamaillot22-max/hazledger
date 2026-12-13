import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { isOutOfCredits } from "./ai-errors";
import { sendErrorAlert } from "./error-alert";

/**
 * Logs an Anthropic API error with its message, and emails the error alert
 * address when the account is out of credits (every AI feature is down until
 * credits are added). The alert is throttled like every other server error.
 * Returns true when the error is the out-of-credits outage.
 */
export function noteAiError(feature: string, error: unknown): boolean {
  if (!(error instanceof Anthropic.APIError)) return false;
  console.error(`[${feature}] Anthropic API error`, error.status, error.message);
  if (!isOutOfCredits(error)) return false;
  void sendErrorAlert({
    message:
      "The Anthropic account is out of credits: the SDS scanner, SDS finder, shelf scan, Ask HazLedger and order reading are all down. " +
      "Add credits in the Anthropic Console (Plans & Billing); the features come back by themselves.",
    method: "AI",
    path: feature,
    route: "anthropic-credits",
    type: "ai-credits",
  });
  return true;
}
