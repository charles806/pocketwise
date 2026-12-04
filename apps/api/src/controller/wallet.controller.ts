import { getErrorMessage } from "../utils/errors.js";
import type { Request, Response } from "express";
import { bankTransferService, transferService, walletService } from "../services/wallet.service.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { externalTransferSchema } from "../validators/transfer.validator.js";
import { fetchBanks, verifyBankAccount } from "../lib/baas.js";
import { cache, CACHE_KEYS, TTL } from "../lib/cache.js";

export const getWallets = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    if (!userId) return sendError(res, "Unauthorized", 401);

    const result = await walletService.getWallet(userId);

    sendSuccess(res, "Wallets fetched successfully", result, 200);
  } catch (error) {
    const message =
      getErrorMessage(error, "Error fetching wallets");

    const status = (error as any)?.statusCode || 500;

    sendError(res, message, status);
  }
};

export const transfer = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    if (!userId) return sendError(res, "Unauthorized", 401);

    const { receiverUserId, amount, reason, reasonId, note } = req.body;

    const result = await transferService.transfer({
      userId,
      receiverUserId,
      amount: Number(amount),
      reason:
        (typeof reason === "string" && reason.trim().length > 0
          ? reason.trim()
          : typeof note === "string" && note.trim().length > 0
            ? note.trim()
            : typeof reasonId === "string" && reasonId.trim().length > 0
              ? reasonId.trim()
              : ""),
    });

    sendSuccess(res, "Transfer successful", result, 200);
  } catch (error) {
    const message =
      getErrorMessage(error, "Error fetching wallets");

    const status = (error as any)?.statusCode || 500;

    sendError(res, message, status);
  }
};

export const bankTransfer = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id
    if (!userId) return sendError(res, "Unauthorized", 401);

    const parsed = externalTransferSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, parsed.error?.issues[0]?.message ?? "Invalid request", 400);
    }

    const { bankCode, accountNumber, accountName, amount, reasonId, note, pin } = parsed.data

    const result = await bankTransferService.sendToBank(userId, {
      bankCode,
      accountNumber,
      accountName,
      amount,
      reasonId,
      note,
      pin,
    })

    sendSuccess(res, "Transfer Successful", result, 200)
  } catch (error) {
    const message =
      getErrorMessage(error, "Transfer failed");

    const status = (error as any)?.statusCode || 500;

    sendError(res, message, status);

  }
}

export const getBanks = async (req: Request, res: Response) => {
  try {
    const cached = await cache.get<Array<{ bankCode: string; bankName: string }>>(CACHE_KEYS.banks);
    if (cached) {
      return sendSuccess(res, "Banks fetched successfully", cached, 200);
    }

    const banks = await fetchBanks();

    await cache.set(CACHE_KEYS.banks, banks, TTL.BANKS);

    sendSuccess(res, "Banks fetched successfully", banks, 200);
  } catch (error) {
    const message =
      getErrorMessage(error, "Error fetching banks");

    const status = (error as any)?.statusCode || 500;

    sendError(res, message, status);
  }
};

export const verifyAccount = async (req: Request, res: Response) => {
  try {
    const bankCode = (req.query.bankCode as string)?.trim() ?? "";
    const accountNumber = (req.query.accountNumber as string)?.trim() ?? "";

    if (!bankCode) {
      return sendError(res, "Bank code is required", 400);
    }

    if (!/^\d{10}$/.test(accountNumber)) {
      return sendError(res, "Account number must be exactly 10 digits", 400);
    }

    const result = await verifyBankAccount(bankCode, accountNumber);

    sendSuccess(res, "Account verified successfully", result, 200);
  } catch (error) {
    const message =
      getErrorMessage(error, "Could not verify account");

    const status = (error as any)?.statusCode || 400;

    sendError(res, message, status);
  }
};
