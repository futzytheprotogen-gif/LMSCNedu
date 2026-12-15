import assert from "node:assert/strict";
import { test } from "node:test";
import { kirimDenganRetrySmtp } from "./email";

test("retries temporary SMTP failures and returns after a successful send", async () => {
  let attempts = 0;

  const result = await kirimDenganRetrySmtp(async () => {
    attempts += 1;
    if (attempts < 3) {
      throw Object.assign(new Error("Temporary SMTP failure"), {
        responseCode: 451,
      });
    }
    return "accepted";
  });

  assert.equal(result, "accepted");
  assert.equal(attempts, 3);
});

test("does not retry permanent SMTP authentication failures", async () => {
  let attempts = 0;
  const failure = Object.assign(new Error("Authentication failed"), {
    code: "EAUTH",
  });

  await assert.rejects(
    kirimDenganRetrySmtp(async () => {
      attempts += 1;
      throw failure;
    }),
    failure
  );
  assert.equal(attempts, 1);
});

test("stops after three temporary SMTP failures", async () => {
  let attempts = 0;
  const failure = Object.assign(new Error("Temporary SMTP failure"), {
    code: "ETIMEDOUT",
  });

  await assert.rejects(
    kirimDenganRetrySmtp(async () => {
      attempts += 1;
      throw failure;
    }),
    failure
  );
  assert.equal(attempts, 3);
});
