import { Sentry } from "../lib/sentry.js";

const isProduction = process.env.NODE_ENV === "production";

type LogMetadata = {
  event?: string;
  requestId?: string;
  operation?: string;
  route?: string;
  method?: string;
  statusCode?: number;
  errorCode?: string;
  durationMs?: number;
  jobName?: string;
  attempt?: number;
};

const allowedMetadataKeys = new Set([
  "event",
  "requestId",
  "operation",
  "route",
  "method",
  "statusCode",
  "errorCode",
  "durationMs",
  "jobName",
  "attempt",
]);

function redact(value: string): string {
  return value
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(
      /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
      "[REDACTED_JWT]",
    )
    .replace(
      /\b(password|passwd|pin|token|secret|authorization|cookie|access[_-]?token|refresh[_-]?token)\b(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;]+)/gi,
      "$1$2[REDACTED]",
    )
    .replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      "[REDACTED_EMAIL]",
    )
    .replace(/\b\d{10,}\b/g, "[REDACTED_NUMBER]");
}

// Only allow known, non-sensitive metadata fields.
function sanitizeMetadata(
  metadata?: LogMetadata,
): Record<string, string | number> {
  if (!metadata) return {};

  const safe: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(metadata)) {
    if (!allowedMetadataKeys.has(key)) continue;

    if (typeof value === "string") {
      safe[key] = redact(value).slice(0, 200);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      safe[key] = value;
    }
  }

  return safe;
}

function getErrorDetails(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: redact(error.message),
      stack: error.stack ? redact(error.stack) : undefined,
    };
  }

  if (typeof error === "string") {
    return {
      name: "Error",
      message: redact(error),
    };
  }

  return {
    name: "UnknownError",
    message: "A non-Error value was thrown",
  };
}

export const logger = {
  debug(message: string, metadata?: LogMetadata) {
    if (isProduction) return;

    console.debug(`[DEBUG] ${redact(message)}`, sanitizeMetadata(metadata));
  },

  info(message: string, metadata?: LogMetadata) {
    console.info(`[INFO] ${redact(message)}`, sanitizeMetadata(metadata));
  },

  warn(message: string, metadata?: LogMetadata) {
    console.warn(`[WARN] ${redact(message)}`, sanitizeMetadata(metadata));
  },

  error(message: string, error?: unknown, metadata?: LogMetadata) {
    const safeMessage = redact(message);
    const safeMetadata = sanitizeMetadata(metadata);
    const errorDetails = error !== undefined
      ? getErrorDetails(error)
      : undefined;

    if (!isProduction) {
      console.error(
        `[ERROR] ${safeMessage}`,
        safeMetadata,
        errorDetails,
      );
      return;
    }

    // Production logs contain no raw error messages or stack traces.
    console.error(`[ERROR] ${safeMessage}`, {
      ...safeMetadata,
      errorName: errorDetails?.name,
    });

    try {
      Sentry.captureMessage(safeMessage, {
        level: "error",
        extra: {
          errorName: errorDetails?.name ?? "Error",
          ...safeMetadata,
        },
      });
    } catch {
      console.error("[LOGGER] Failed to report error to Sentry");
    }
  },
};

export function debug(arg0: string) {
    throw new Error("Function not implemented.");
}


export function info(arg0: string) {
    throw new Error("Function not implemented.");
}


export function warn(arg0: string) {
    throw new Error("Function not implemented.");
}


export function error(arg0: string, testError: Error) {
    throw new Error("Function not implemented.");
}
