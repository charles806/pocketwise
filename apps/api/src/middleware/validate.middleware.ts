import type { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/response.js";
import { z } from "zod";

export const validate = (schema: z.ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // For GET requests, parse query params; for others, parse body
    const isGet = req.method === "GET";
    const source = isGet ? req.query : req.body;

    const result = schema.safeParse(source);

    if (!result.success) {
      const issues = result.error?.issues || [];
      const errorMsg = issues[0]?.message || "Invalid request";

      console.error(
        `[Validation Error] Path: ${req.path}, Message: ${errorMsg}`,
        issues,
      );

      return sendError(res, errorMsg, 400);
    }

    if (isGet) {
      // Hand the coerced values downstream so services receive numbers and
      // booleans rather than raw strings.
      //
      // Express 5 defines `query` as a getter-only accessor on the request
      // prototype, so `req.query = parsed` throws a TypeError. Defining an
      // own property on the instance shadows the getter instead. We replace
      // (rather than merge) the object so keys Zod stripped don't survive as
      // raw query strings.
      Object.defineProperty(req, "query", {
        value: result.data as any,
        writable: true,
        configurable: true,
      });
    }

    return next();
  };
};

/**
 * Validates route parameters, which `validate` does not cover: it only reads the
 * body (non-GET) or the query string (GET).
 *
 * Added because a non-UUID `:userId` was reaching Prisma and throwing, which
 * the error middleware turned into a 500 — reporting a broken server for what
 * was really a malformed request.
 */
export const validateParams = (schema: z.ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      const issues = result.error?.issues || [];
      const errorMsg = issues[0]?.message || "Invalid request parameters";

      console.error(
        `[Validation Error] Params: ${req.path}, Message: ${errorMsg}`,
        issues,
      );

      return sendError(res, errorMsg, 400);
    }

    return next();
  };
};
