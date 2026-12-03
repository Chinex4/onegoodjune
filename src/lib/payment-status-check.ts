import "server-only";
import { deliverWelcome } from "./email/delivery";
import { PaystackError, verifyTransaction, type PaystackTransaction } from "./paystack";
import {
  applyTransaction,
  markChecked,
  stalePendingRegistrations,
} from "./registrations";
// A registration is "pending" from the moment the form is sent. Paystack only
// tells us about successful payments, so a checkout someone closed would stay
// pending forever. When the admin dashboard loads, ask Paystack about pending
// checkouts older than 30 minutes: it reports unpaid ones as "abandoned".
export const CHECK_AFTER_MS = 30 * 60 * 1000;
const BATCH = 15;
export async function refreshPendingStatuses({
  now = new Date(),
  verify = verifyTransaction,
}: {
  now?: Date;
  verify?: (reference: string) => Promise<PaystackTransaction>;
} = {}) {
  if (!process.env.PAYSTACK_SECRET_KEY) return 0;
  const stale = await stalePendingRegistrations(now, CHECK_AFTER_MS, BATCH);
  let changed = 0;
  // Five at a time keeps the dashboard quick without flooding Paystack.
  for (let i = 0; i < stale.length; i += 5) {
    await Promise.all(
      stale.slice(i, i + 5).map(async ({ reference }) => {
        try {
          const registration = await applyTransaction(await verify(reference), "check");
          await markChecked(reference, now);
          if (registration?.status && registration.status !== "pending") changed++;
          if (registration?.status === "paid" && registration.reference === reference)
            await deliverWelcome(reference);
        } catch (error) {
          // Paystack has no record when checkout never opened: nothing was paid.
          const missing =
            error instanceof PaystackError && /not found/i.test(error.message);
          await markChecked(reference, now, missing ? "abandoned" : undefined).catch(() => {});
          if (missing) changed++;
          else
            console.error(
              "Payment status check failed:",
              error instanceof Error ? error.message : error,
            );
        }
      }),
    );
  }
  return changed;
}
