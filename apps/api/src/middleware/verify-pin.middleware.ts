import type { Request, Response, NextFunction } from "express";
import prisma from "../lib/prisma.js";
import bcrypt from "bcrypt";
import { sendError } from "../utils/response.js";

const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 45;
const NOW = () => new Date();

export const verifyTransferPin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const { pin } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return sendError(res, "Unauthorized", 401);
  }

  if (!pin) {
    return sendError(res, "Transfer PIN is required", 400);
  }

  // Atomically clear expired lockout (if any) and fetch current state
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      transferPin: true,
      pinAttemptCount: true,
      pinLockedUntil: true,
    },
  });

  if (!user?.transferPin) {
    return sendError(
      res,
      "PIN not set up. Please set your transfer PIN first.",
      403,
    );
  }

  // If lockout expired, clear it atomically before proceeding
  if (user.pinLockedUntil && user.pinLockedUntil <= NOW()) {
    await prisma.user.update({
      where: { id: userId, pinLockedUntil: { lte: NOW() } },
      data: { pinLockedUntil: null, pinAttemptCount: 0 },
    });
    user.pinLockedUntil = null;
    user.pinAttemptCount = 0;
  }

  // Check if PIN is currently locked (after potential expiry clearance)
  if (user.pinLockedUntil && user.pinLockedUntil > NOW()) {
    const minutesLeft = Math.ceil(
      (user.pinLockedUntil.getTime() - Date.now()) / (1000 * 60),
    );
    return sendError(
      res,
      `PIN locked due to too many failed attempts. Try again in ${minutesLeft} minutes or reset your password (requires OTP).`,
      429,
    );
  }

  // Verify PIN
  const isValid = await bcrypt.compare(pin.toString(), user.transferPin);

  if (!isValid) {
    // Atomically increment attempt counter and conditionally set lockout
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        pinAttemptCount: { increment: 1 },
        // Set lockout only when crossing the threshold
        pinLockedUntil: {
          set:
            user.pinAttemptCount + 1 >= MAX_PIN_ATTEMPTS
              ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
              : null,
        },
      },
      select: { pinAttemptCount: true, pinLockedUntil: true },
    });

    const newAttemptCount = updated.pinAttemptCount;

    if (newAttemptCount >= MAX_PIN_ATTEMPTS) {
      return sendError(
        res,
        `Too many failed PIN attempts. PIN locked for ${LOCKOUT_MINUTES} minutes. Try again later or reset your password (requires OTP).`,
        429,
      );
    }

    return sendError(res, `Invalid PIN. ${MAX_PIN_ATTEMPTS - newAttemptCount} attempts remaining.`, 400);
  }

  // PIN is valid - atomically reset counter and lockout if either was set
  if (user.pinAttemptCount > 0 || user.pinLockedUntil) {
    await prisma.user.update({
      where: { id: userId },
      data: { pinAttemptCount: 0, pinLockedUntil: null },
    });
  }

  next();
};