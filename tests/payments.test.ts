import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";
import { registrationSchema } from "../src/lib/registration-schema";
import { getProgram, programs } from "../src/lib/programs";
import type { PaystackTransaction } from "../src/lib/paystack";

let mongo: MongoMemoryServer;
before(async () => {
  // A busy machine (dev server, builds) can take longer than the 10s default.
  mongo = await MongoMemoryServer.create({
    instance: { launchTimeout: 60000 },
  });
  process.env.MONGODB_URI = mongo.getUri();
  process.env.MONGODB_DB = "ogj-test";
  process.env.PAYSTACK_SECRET_KEY = "sk_test_unit";
  process.env.ADMIN_SESSION_SECRET = "x".repeat(40);
  process.env.ADMIN_PASSWORD = "correct horse";
});
after(async () => {
  const { getDb } = await import("../src/lib/mongodb");
  await (await getDb()).client.close();
  await mongo.stop();
});
const input = {
  name: "Ada Obi",
  email: "Ada@Example.com",
  phone: "+234 801 234 5678",
  program: "sog-riser",
};
const tx = (
  reference: string,
  overrides: Partial<PaystackTransaction> = {},
): PaystackTransaction => ({
  id: 1,
  reference,
  status: "success",
  amount: getProgram("sog-riser")!.amount,
  currency: "NGN",
  channel: "card",
  paid_at: "2026-10-30T10:00:00.000Z",
  customer: { email: "ada@example.com", customer_code: "CUS_1" },
  ...overrides,
});

test("prices match the sales copy and are charged in kobo", () => {
  assert.deepEqual(
    programs.map((p) => [p.id, p.amount / 100]),
    [
      ["sog-riser", 12500],
      ["sog-builder", 75000],
      ["sog-visionary", 55000],
      ["fiction-waitlist", 27500],
      ["author-consultation", 101250],
      ["spotlight-basic", 25000],
      ["spotlight-standard", 35000],
      ["spotlight-elite", 52000],
    ],
  );
});
test("Launch Spotlight requires the book title; other programs don't", () => {
  const spotlight = { ...input, program: "spotlight-basic" };
  const missing = registrationSchema.safeParse(spotlight);
  assert.equal(missing.success, false);
  assert.deepEqual(Object.keys(missing.error!.flatten().fieldErrors), [
    "bookTitle",
  ]);
  assert.equal(
    registrationSchema.safeParse({ ...spotlight, bookTitle: "Rain Season" })
      .success,
    true,
  );
  assert.equal(
    registrationSchema.safeParse({ ...input, program: "author-consultation" })
      .success,
    true,
  );
});
test("event registration closes at the start time or when editors close it", async () => {
  const { registrationIsOpen } = await import("../src/lib/event-registrations");
  const now = Date.parse("2026-10-30T12:00:00Z");
  assert.equal(
    registrationIsOpen({ startsAt: "2026-11-01T19:00:00Z" }, now),
    true,
  );
  assert.equal(
    registrationIsOpen({ startsAt: "2026-10-23T19:00:00Z" }, now),
    false,
  );
  assert.equal(
    registrationIsOpen(
      { startsAt: "2026-11-01T19:00:00Z", registrationOpen: false },
      now,
    ),
    false,
  );
});
test("registration form requires name, email, phone and a known program", () => {
  assert.equal(registrationSchema.safeParse(input).success, true);
  const bad = registrationSchema.safeParse({
    name: "A",
    email: "nope",
    phone: "12",
    program: "free-stuff",
  });
  assert.equal(bad.success, false);
  assert.deepEqual(Object.keys(bad.error!.flatten().fieldErrors).sort(), [
    "email",
    "name",
    "phone",
    "program",
  ]);
});
test("webhook signatures are HMAC-SHA512 of the raw body", async () => {
  const { isValidSignature } = await import("../src/lib/paystack");
  const body = JSON.stringify({ event: "charge.success" });
  const signature = crypto
    .createHmac("sha512", "sk_test_unit")
    .update(body)
    .digest("hex");
  assert.equal(isValidSignature(body, signature), true);
  assert.equal(isValidSignature(body + " ", signature), false);
  assert.equal(isValidSignature(body, null), false);
  assert.equal(isValidSignature(body, "abc"), false);
});
test("a verified payment marks the registration paid and is idempotent", async () => {
  const { createRegistration, applyTransaction, findRegistration } =
    await import("../src/lib/registrations");
  const program = getProgram("sog-riser")!;
  const reg = await createRegistration(
    registrationSchema.parse(input),
    program,
  );
  assert.equal(reg.status, "pending");
  assert.equal(reg.email, "ada@example.com");
  await applyTransaction(tx(reg.reference), "callback");
  await applyTransaction(tx(reg.reference), "webhook");
  // A late "abandoned" verify must never undo a successful payment.
  await applyTransaction(
    tx(reg.reference, { status: "abandoned" }),
    "callback",
  );
  const saved = await findRegistration(reg.reference);
  assert.equal(saved?.status, "paid");
  assert.equal(saved?.paidAt?.toISOString(), "2026-10-30T10:00:00.000Z");
});
test("an underpaid transaction is recorded as failed, not paid", async () => {
  const { createRegistration, applyTransaction } =
    await import("../src/lib/registrations");
  const reg = await createRegistration(
    registrationSchema.parse(input),
    getProgram("sog-riser")!,
  );
  const saved = await applyTransaction(
    tx(reg.reference, { amount: 100 }),
    "webhook",
  );
  assert.equal(saved?.status, "failed");
});
test("deleting a test registration removes it and its payment records only", async () => {
  const { createRegistration, applyTransaction, deleteRegistration, findRegistration } =
    await import("../src/lib/registrations");
  const { getDb } = await import("../src/lib/mongodb");
  const program = getProgram("sog-riser")!;
  const doomed = await createRegistration(registrationSchema.parse(input), program);
  const kept = await createRegistration(registrationSchema.parse(input), program);
  await applyTransaction(tx(doomed.reference), "webhook");
  await applyTransaction(tx(kept.reference), "webhook");
  assert.equal(await deleteRegistration(doomed.reference), true);
  assert.equal(await findRegistration(doomed.reference), null);
  assert.ok(await findRegistration(kept.reference));
  const payments = (await getDb()).collection("payments");
  assert.equal(await payments.countDocuments({ reference: doomed.reference }), 0);
  assert.equal(await payments.countDocuments({ reference: kept.reference }), 1);
  assert.equal(await deleteRegistration(doomed.reference), false);
  assert.equal(await deleteRegistration("not a reference"), false);
});
test("stale pending checkouts are rechecked with Paystack and marked abandoned", async () => {
  const { createRegistration, findRegistration } = await import("../src/lib/registrations");
  const { refreshPendingStatuses, CHECK_AFTER_MS } = await import("../src/lib/payment-status-check");
  const { PaystackError } = await import("../src/lib/paystack");
  const program = getProgram("sog-riser")!;
  const make = () => createRegistration(registrationSchema.parse(input), program);
  const [closed, neverOpened, ongoing] = [await make(), await make(), await make()];
  const asked: string[] = [];
  const verify = async (reference: string) => {
    asked.push(reference);
    if (reference === neverOpened.reference)
      throw new PaystackError("Transaction reference not found");
    return tx(reference, { status: reference === closed.reference ? "abandoned" : "ongoing" });
  };
  // Too recent: Paystack isn't asked yet.
  await refreshPendingStatuses({ now: new Date(), verify });
  assert.equal(asked.length, 0);
  const later = new Date(Date.now() + CHECK_AFTER_MS + 1000);
  await refreshPendingStatuses({ now: later, verify });
  assert.equal((await findRegistration(closed.reference))?.status, "abandoned");
  assert.equal((await findRegistration(neverOpened.reference))?.status, "abandoned");
  const stillOpen = await findRegistration(ongoing.reference);
  assert.equal(stillOpen?.status, "pending");
  assert.equal(stillOpen?.paystackCheckedAt?.getTime(), later.getTime());
  // Checked moments ago, so the next dashboard visit doesn't ask again.
  const count = asked.length;
  await refreshPendingStatuses({ now: new Date(later.getTime() + 60_000), verify });
  assert.equal(asked.length, count);
});
test("admin sessions expire and reject tampering", async () => {
  const { createSessionToken, isValidSessionToken, passwordMatches } =
    await import("../src/lib/admin-auth");
  const now = Date.now();
  const token = createSessionToken(now);
  assert.equal(isValidSessionToken(token, now + 1000), true);
  assert.equal(isValidSessionToken(token, now + 13 * 3600 * 1000), false);
  assert.equal(isValidSessionToken(token.replace(/.$/, "0"), now), false);
  assert.equal(passwordMatches("correct horse"), true);
  assert.equal(passwordMatches("wrong"), false);
});

test("welcome delivery skips unpaid registrations, locks concurrent retries and retries SMTP failure", async () => {
  const { deliverWelcome } = await import("../src/lib/email/delivery");
  const { createRegistration } = await import("../src/lib/registrations");
  const { getDb } = await import("../src/lib/mongodb");
  const col = (await getDb()).collection("registrations");
  const registration = await createRegistration(
    input,
    getProgram("sog-riser")!,
  );
  let sends = 0;
  const sender = async () => {
    sends++;
    await new Promise((r) => setTimeout(r, 20));
    return "test-message-id";
  };
  await deliverWelcome(registration.reference, sender);
  assert.equal(sends, 0);
  await col.updateOne(
    { reference: registration.reference },
    { $set: { status: "paid" } },
  );
  await Promise.allSettled([
    deliverWelcome(registration.reference, sender),
    deliverWelcome(registration.reference, sender),
  ]);
  assert.equal(sends, 1);
  assert(
    (await col.findOne({ reference: registration.reference }))?.welcomeEmail
      .sentAt,
  );
  await deliverWelcome(registration.reference, sender);
  assert.equal(sends, 1);
  const retry = await createRegistration(input, getProgram("sog-riser")!);
  await col.updateOne(
    { reference: retry.reference },
    { $set: { status: "paid" } },
  );
  await assert.rejects(
    deliverWelcome(retry.reference, async () => {
      throw new Error("SMTP unavailable");
    }),
  );
  const failed = await col.findOne({ reference: retry.reference });
  assert(failed?.welcomeEmail.failedAt);
  assert(!failed?.welcomeEmail.sentAt);
  await deliverWelcome(retry.reference, sender);
  assert(
    (await col.findOne({ reference: retry.reference }))?.welcomeEmail.sentAt,
  );
});
