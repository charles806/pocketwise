import { getErrorMessage } from "../utils/errors.js";
import type { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/response.js";
import { z } from "zod";

export const validate = (schema: z.ZodType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // For GET requests, parse query params; for others, parse body
      const isGet = req.method === "GET";
      const source = isGet ? req.query : req.body;
      const result = schema.safeParse(source);

      if (result.success) {
        // Store coerced values so services receive numbers, not strings
        if (isGet) {
          req.query = result.data as any;
        }
        return next();
      }

      const issues = result.error?.issues || [];
      const errorMsg = issues[0]?.message || "Invalid request";
      
      console.error(`[Validation Error] Path: ${req.path}, Message: ${errorMsg}`, issues);
      
      return sendError(res, errorMsg, 400);
    } catch (error) {
      console.error("[Validation Middleware Exception]", error);
      sendError(
        res,
        getErrorMessage(error, "Invalid request"),
        400,
      );
    }
  };
};
