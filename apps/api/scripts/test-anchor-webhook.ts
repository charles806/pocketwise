import "dotenv/config";
import crypto from "crypto";
import fs from "fs";

// ─────────────────────────────────────────────────────────────────────────────
// Anchor webhook signature test CLI
//
// Sends a POST to the local /api/v1/webhooks/anchor endpoint with an
// x-anchor-signature header computed exactly the way Anchor does:
//
//   x-anchor-signature = base64( HMAC_SHA1( rawBody, ANCHOR_WEBHOOK_SECRET ) )
//
// This exercises the exact 401 code path in webhook.controller.ts#verifyAnchorSignature
// without needing Anchor to send anything.
//
// Required env (from .env): ANCHOR_WEBHOOK_SECRET
// Optional:
//   WEBHOOK_URL           (default "http://localhost:1000/api/v1/webhooks/anchor")
//   WEBHOOK_TEST_PAYLOAD  (file path to a JSON payload; defaults to an inline
//                          nip.inbound.completed payload)
//
// Run:
//   npx tsx scripts/test-anchor-webhook.ts
// ─────────────────────────────────────────────────────────────────────────────

const secret = process.env.ANCHOR_WEBHOOK_SECRET;

if (!secret) {
  console.error("Missing ANCHOR_WEBHOOK_SECRET in env");
  process.exit(1);
}

const url =
  process.env.WEBHOOK_URL ??
  "http://localhost:1000/api/v1/webhooks/anchor";

const DEFAULT_PAYLOAD = {
  type: "nip.inbound.completed",
  data: {
    id: "test-event-1",
    type: "event",
    relationships: {
      account: { data: { id: "test-deposit-account-id" } },
    },
  },
  included: [
    {
      id: "test-transfer-1",
      type: "InboundNIPTransfer",
      attributes: {
        amount: 50000,
        reference: "TEST-REF-123",
        status: "successful",
      },
    },
  ],
};

let payloadObj: unknown;
if (process.env.WEBHOOK_TEST_PAYLOAD) {
  payloadObj = JSON.parse(fs.readFileSync(process.env.WEBHOOK_TEST_PAYLOAD, "utf8"));
} else {
  payloadObj = DEFAULT_PAYLOAD;
}

// JSON.stringify emits the exact wire body Anchor sends (compact, key order
// preserved). The HMAC must be computed over the exact bytes transmitted.
const rawBody = JSON.stringify(payloadObj);

const hmacSha1Base64 = crypto
  .createHmac("sha1", secret)
  .update(rawBody)
  .digest("base64");

const main = async () => {
  console.log("URL:            ", url);
  console.log("Secret length:  ", secret.length);
  console.log("Body:           ", rawBody.slice(0, 200));
  console.log("x-anchor-signature:", hmacSha1Base64);

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-anchor-signature": hmacSha1Base64,
      },
      body: rawBody,
    });
  } catch (error) {
    console.error("Request failed:", (error as Error).message);
    process.exit(1);
  }

  const text = await res.text();
  console.log("Status:         ", res.status);
  console.log("Response:       ", text.slice(0, 500));

  process.exit(res.status >= 200 && res.status < 300 ? 0 : 1);
};

main();