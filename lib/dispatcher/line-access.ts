import { PAID_ACCESS_STATUSES } from "@/lib/billing";
import { TRIAL_CALLS, TRIAL_DAYS } from "@/lib/dispatcher/plans";

const DAY_MS = 24 * 60 * 60 * 1000;

export type LineAccess =
  | { allowed: true }
  | { allowed: false; reason: "trial_expired" | "trial_calls_used" };

/**
 * Whether Jessica may answer a business's calls right now.
 *
 * Paying customers (active, trialing or past-due Paddle subscriptions) are
 * always answered. Everyone else gets the free trial: TRIAL_DAYS from when
 * the line was set up, or TRIAL_CALLS billable calls, whichever comes first.
 * The rule matches the trial copy on the pricing page and in the billing
 * dashboard.
 */
export function lineAccess(input: {
  subscriptionStatus: string | null;
  trialStartedAt: string;
  /** Billable calls answered since the trial started (see billableCallsSince). */
  trialCallsUsed: number;
  now?: number;
}): LineAccess {
  if (input.subscriptionStatus && PAID_ACCESS_STATUSES.includes(input.subscriptionStatus)) {
    return { allowed: true };
  }
  const now = input.now ?? Date.now();
  const endsAt = new Date(input.trialStartedAt).getTime() + TRIAL_DAYS * DAY_MS;
  if (now >= endsAt) return { allowed: false, reason: "trial_expired" };
  if (input.trialCallsUsed >= TRIAL_CALLS) return { allowed: false, reason: "trial_calls_used" };
  return { allowed: true };
}
