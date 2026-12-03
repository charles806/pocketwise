import "dotenv/config";
import { Sentry } from "./lib/sentry.js";
import { getErrorMessage } from "./utils/errors.js";
import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { sendSuccess, sendError } from "./utils/response.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import authRouter from "./routes/auth.routes.js";
import waitlistRouter from "./routes/waitlist.routes.js";
import walletRouter from "./routes/wallet.routes.js";
import transactionRouter from "./routes/transaction.routes.js";
import savingsGoalRouter from "./routes/savings-goal.routes.js";
import keepAliveRouter from "./routes/keep-alive.routes.js";
import walletSplitRouter from "./routes/wallet-split.routes.js";
import notificationsRouter from "./features/notifications/notification.routes.js";
import internalTransferRouter from "./routes/internal-transfer.routes.js";
import bankRecipientRouter from "./routes/bank-recipent.routes.js";
import p2pRecipientRouter from "./routes/p2p-recipient.routes.js";
import emergencyUnlockRouter from "./routes/emergency-unlock.routes.js";
import { checkRedisConnection } from "./lib/redis.js";
import bankTransferRouter from "./routes/bank-transfer.routes.js";
import kycRouter from "./routes/kyc.routes.js";
import adminAccountRouter from "./routes/admin-account.routes.js";
import adminAuthRouter from "./routes/admin-auth.routes.js";
import adminRouter from "./routes/admin.routes.js";
import analyticsAuthRoutes from "./routes/analytics-auth.routes.js"
import analyticsRoutes from "./routes/analytics.routes.js"
const PORT = process.env.PORT;
const FRONTEND_URL = process.env.FRONTEND_URL;
const MOBILE_URL = process.env.MOBILE_URL;
const ANALYICS_URL = process.env.ANALYTICS_URL

// Validate required environment variables
if (!FRONTEND_URL) {
  throw new Error("FRONTEND_URL environment variable is required");
}

// SMTP configuration (for transactional emails via Zoho)
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;

if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
  const missing = [];
  if (!SMTP_HOST) missing.push("SMTP_HOST");
  if (!SMTP_PORT) missing.push("SMTP_PORT");
  if (!SMTP_USER) missing.push("SMTP_USER");
  if (!SMTP_PASS) missing.push("SMTP_PASS");
  console.warn(
    `[Config] SMTP not fully configured (missing: ${missing.join(", ")}). Transactional emails will fail.`,
  );
  // Don't throw in development - allow running without SMTP for local dev
  if (process.env.NODE_ENV === "production") {
    throw new Error(`SMTP configuration incomplete: ${missing.join(", ")} required`);
  }
}

const app = express();
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        connectSrc: [
          // "'self'",
          // "https://api.getanchor.co",
          // "https://api.sandbox.getanchor.co",
          // "https://*.upstash.io",
          // "https://fcm.googleapis.com",
        ],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:"],
        // styleSrc omitted: API returns JSON, no styles needed
      },
    },
    crossOriginOpenerPolicy: { policy: "same-origin" },
    crossOriginResourcePolicy: { policy: "same-origin" },
  }),
);
app.use(cookieParser());
//DO NOT TOUCH OR MOVE LINE 35 to 37 Don't touch !!!!!!!!!!
import { webhookRoutes } from "./routes/webhook.routes.js";
import { jobsRouter } from "./routes/jobs.routes.js";
app.use("/api/v1/webhooks", webhookRoutes);
// Mounted here (before express.json) so QStash runner routes keep their raw bodies.
app.use("/api/internal/jobs", jobsRouter);
app.use(express.json({ limit: "10mb" }));
if (!FRONTEND_URL) {
  throw new Error("FRONTEND_URL environment variable is required");
}

/**
 * CORS allow-list.
 *
 * Each variable may hold a single origin or a comma-separated list, so a
 * deployment can allow more than one admin host (e.g. a Vercel preview plus
 * production) without a code change. Entries are trimmed and empty ones
 * dropped so a trailing comma or a blank line in .env cannot smuggle in an
 * empty origin, which the cors package treats as "reflect anything".
 */
function parseOrigins(value?: string): string[] {
  if (!value || !value.trim()) return [];
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

const allowedOrigins = [
  ...parseOrigins(FRONTEND_URL),
  ...parseOrigins(MOBILE_URL),
  ...parseOrigins(ANALYICS_URL),
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.get("/", (req: Request, res: Response) => {
  try {
    sendSuccess(res, "Welcome to PocketWise API");
  } catch (error) {
    const message = getErrorMessage(error, "Internal Server Error");
    sendError(res, message);
  }
});

// if (process.env.NODE_ENV !== "production") {
//   app.get("/debug-sentry", function mainHandler(req, res) {
//     throw new Error("My first Sentry error!");
//   });
// }

app.get("/api/v1/health", (req: Request, res: Response) => {
  res.status(200).json({ success: true, message: "PocketWise API is running" });
});

//Auth Routes
app.use("/api/v1/auth", authRouter);
//Waitlist Routes
app.use("/api/v1/waitlist", waitlistRouter);
//Main App Routes
app.use("/api/v1/wallets", walletRouter);
app.use("/api/v1/transactions", transactionRouter);
app.use("/api/v1/savings-goals", savingsGoalRouter);
app.use("/api/v1/wallet-split", walletSplitRouter);
app.use("/api/v1/notifications", notificationsRouter);
app.use("/api/v1/wallets/internal-transfer", internalTransferRouter);
app.use("/api/v1/wallets/recent-recipients", bankRecipientRouter);
app.use("/api/v1/wallets/recent-p2p-recipients", p2pRecipientRouter);
app.use("/api/v1/wallets/emergency-unlock", emergencyUnlockRouter);
app.use("/api/v1/transfers/bank", bankTransferRouter);
app.use("/api/v1/kyc", kycRouter);
//Admin Routes
app.use("/api/v1/admin/auth", adminAuthRouter);
app.use("/api/v1/admin/accounts", adminAccountRouter);
app.use("/api/v1/admin", adminRouter);

//Analytics Routes
app.use("/api/v1/analytics/auth", analyticsAuthRoutes)
app.use("/api/v1/analytics", analyticsRoutes)
//Internal Routes
app.use("/api/internal/keep-alive", keepAliveRouter);

Sentry.setupExpressErrorHandler(app);

//Error Handling Middleware
app.use(errorMiddleware);

app.listen(PORT, async () => {
  console.log(`Server is running on port http://localhost:${PORT}`);
  await checkRedisConnection();
});

export default app;
