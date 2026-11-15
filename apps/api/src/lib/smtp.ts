import nodemailer, { type Transporter, type TransportOptions, type VerifyCallback } from "nodemailer";
import { Sentry } from "./sentry.js";

interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  pool?: boolean;
  maxConnections?: number;
  maxMessages?: number;
  rateDelta?: number;
  rateLimit?: number;
  // Token bucket rate limiter settings (optional)
  rateLimiter?: {
    tokensPerInterval: number;
    intervalMs: number;
  };
}

/**
 * Token bucket rate limiter for controlling email send rate.
 * Allows burst up to tokensPerInterval, then refills at intervalMs.
 */
class TokenBucketRateLimiter {
  private tokens: number;
  private lastRefill: number;
  private readonly tokensPerInterval: number;
  private readonly intervalMs: number;

  constructor(tokensPerInterval: number, intervalMs: number) {
    this.tokensPerInterval = tokensPerInterval;
    this.intervalMs = intervalMs;
    this.tokens = tokensPerInterval;
    this.lastRefill = Date.now();
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = now - this.lastRefill;
    const refillAmount = Math.floor(elapsed / this.intervalMs) * this.tokensPerInterval;

    if (refillAmount > 0) {
      this.tokens = Math.min(this.tokensPerInterval, this.tokens + refillAmount);
      this.lastRefill = now;
    }
  }

  async take(): Promise<void> {
    this.refill();

    if (this.tokens >= 1) {
      this.tokens -= 1;
      return;
    }

    // Wait for next refill
    const waitTime = this.intervalMs - (Date.now() - this.lastRefill);
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, waitTime) + 1));
    return this.take();
  }

  getAvailableTokens(): number {
    this.refill();
    return this.tokens;
  }
}

interface EmailPayload {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
  text?: string | undefined;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    content: string | Buffer;
    contentType: string;
  }>;
}
interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  retryable?: boolean;
}

class SMTPClient {
  private transporter: Transporter | null = null;
  private config: SMTPConfig;
  private initialized = false;
  private rateLimiter: TokenBucketRateLimiter | null = null;

  constructor(config: SMTPConfig) {
    this.config = {
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      rateDelta: 1000,
      rateLimit: 5,
      ...config,
    };

    // Initialize rate limiter if configured
    if (this.config.rateLimiter) {
      this.rateLimiter = new TokenBucketRateLimiter(
        this.config.rateLimiter.tokensPerInterval,
        this.config.rateLimiter.intervalMs,
      );
    }
  }

  private initialize(): void {
    if (this.initialized) return;

    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure,
      auth: this.config.auth,
      pool: this.config.pool,
      maxConnections: this.config.maxConnections,
      maxMessages: this.config.maxMessages,
      rateDelta: this.config.rateDelta,
      rateLimit: this.config.rateLimit,
    } as TransportOptions);

    this.transporter.verify((error) => {
      if (error) {
        console.error("[SMTP] Connection verification failed:", error);
        Sentry.captureException(error, {
          tags: { component: "smtp", action: "verify" },
          extra: { host: this.config.host, port: this.config.port },
        });
      } else {
        console.log(`[SMTP] Connected to ${this.config.host}:${this.config.port}`);
      }
    });

    this.initialized = true;
  }

  private isRetryableError(error: Error & { code?: string; responseCode?: number }): boolean {
    // Network errors
    if (["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "ENETUNREACH", "EAI_AGAIN"].includes(error.code || "")) {
      return true;
    }

    // SMTP transient error codes
    const transientCodes = [421, 450, 451, 452];
    if (error.responseCode && transientCodes.includes(error.responseCode)) {
      return true;
    }

    // Nodemailer specific transient errors
    if (error.message.includes("timeout") || error.message.includes("socket")) {
      return true;
    }

    return false;
  }

  async send(payload: EmailPayload, retries = 3): Promise<SendResult> {
    this.initialize();

    if (!this.transporter) {
      return { success: false, error: "Transporter not initialized", retryable: false };
    }

    // Apply rate limiting if configured
    if (this.rateLimiter) {
      await this.rateLimiter.take();
    }

    const toArray = Array.isArray(payload.to) ? payload.to : [payload.to];
    const attemptContext = {
      to: toArray.join(", "),
      subject: payload.subject,
      from: payload.from,
    };

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const info = await this.transporter.sendMail({
          from: payload.from,
          to: toArray.join(", "),
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
          replyTo: payload.replyTo,
          cc: payload.cc ? (Array.isArray(payload.cc) ? payload.cc.join(", ") : payload.cc) : undefined,
          bcc: payload.bcc ? (Array.isArray(payload.bcc) ? payload.bcc.join(", ") : payload.bcc) : undefined,
          attachments: payload.attachments,
        });

        console.log(`[SMTP] Email sent successfully to ${toArray.join(", ")} (MessageID: ${info.messageId})`);
        return { success: true, messageId: info.messageId };
      } catch (error) {
        const err = error as Error & { code?: string; responseCode?: number };
        const retryable = this.isRetryableError(err);

        console.error(`[SMTP] Send attempt ${attempt}/${retries} failed:`, {
          ...attemptContext,
          error: err.message,
          code: err.code,
          responseCode: err.responseCode,
          retryable,
        });

        Sentry.captureException(err, {
          tags: { component: "smtp", action: "send", attempt: String(attempt) },
          extra: { ...attemptContext, error: err.message, code: err.code, responseCode: err.responseCode },
          level: attempt === retries ? "error" : "warning",
        });

        if (!retryable || attempt === retries) {
          return {
            success: false,
            error: err.message,
            retryable: false,
          };
        }

        // Exponential backoff: 1s, 2s, 4s...
        const delay = Math.pow(2, attempt - 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    return { success: false, error: "Max retries exceeded", retryable: false };
  }

  async close(): Promise<void> {
    if (this.transporter) {
      this.transporter.close();
      this.transporter = null;
      this.initialized = false;
    }
  }

  isReady(): boolean {
    return this.initialized && this.transporter !== null;
  }
}

// Singleton instance
let smtpClient: SMTPClient | null = null;

export function getSMTPClient(): SMTPClient {
  if (!smtpClient) {
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || "587", 10);
    const secure = process.env.SMTP_SECURE === "true";
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      throw new Error("SMTP configuration missing: SMTP_HOST, SMTP_USER, SMTP_PASS required");
    }

    // Configure rate limiter for Zoho SMTP (adjust based on plan)
    // Default: 10 emails per second (can be overridden via env)
    const tokensPerInterval = parseInt(process.env.SMTP_RATE_LIMIT_TOKENS || "10", 10);
    const intervalMs = parseInt(process.env.SMTP_RATE_LIMIT_INTERVAL || "1000", 10);

    smtpClient = new SMTPClient({
      host,
      port,
      secure,
      auth: { user, pass },
      rateLimiter: { tokensPerInterval, intervalMs },
    });
  }
  return smtpClient;
}

export function resetSMTPClient(): void {
  if (smtpClient) {
    smtpClient.close();
    smtpClient = null;
  }
}

export { SMTPClient, type EmailPayload, type SendResult };