import { z } from "zod";

export const analyticsLoginSchema = z.object({
    email: z.string()
        .trim()
        .email("Please provide a valid email address")
        .toLowerCase(),
    password: z.string().min(1, "Password is required"),
});

export const analyticsRefreshSchema = z
  .object({
    refreshToken: z.string().min(1, "Refresh token is required").optional(),
  })
  .optional();

export const analyticsLogoutSchema = z
  .object({
    refreshToken: z.string().min(1, "Refresh token is required").optional(),
  })
  .optional();
