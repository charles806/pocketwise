import prisma from "../lib/prisma.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { sendWelcomeEmail, sendOtpEmail } from "../lib/mail.js";
import crypto from "crypto";
import { generateMockAccountNumber } from "../utils/account.js";
import { cache, CACHE_KEYS, TTL } from "../lib/cache.js";
import { redis, safeRedis } from "../lib/redis.js";
import { sendSMS, formatNigerianPhone } from "../lib/sms.js";
import { createCustomer } from "../lib/baas.js";

interface SignupInput {
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  phoneNumber?: string;
  dateOfBirth: string;
  password: string;
  primaryGoal?: string;
  accountNumber: string;
}

interface LoginInput {
  email: string;
  password: string;
}

const OTP_MAX_ATTEMPTS = 5;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MINUTES = 30;
const NOW = () => new Date();

const safeCompare = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const consumeOtpAttempt = async (
  attemptsKey: string,
  otpKey: string,
): Promise<boolean> => {
  try {
    const count = await redis.incr(attemptsKey);
    if (count === 1) {
      await redis.expire(attemptsKey, TTL.OTP).catch(() => { });
    }
    if (count > OTP_MAX_ATTEMPTS) {
      await redis.del(attemptsKey).catch(() => { });
      await cache.del(otpKey);
      return false;
    }
    return true;
  } catch {
    return true;
  }
};

const authService = {
  async signup(data: SignupInput) {
    const {
      firstName,
      lastName,
      userName,
      email: rawEmail,
      phoneNumber,
      dateOfBirth,
      password,
      primaryGoal,
      accountNumber,
    } = data;

    const email = rawEmail.toLowerCase();

    const existingEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingEmail) {
      const error = new Error("Email already in use") as any;
      error.statusCode = 409;
      throw error;
    }

    const existingPhoneNumber = phoneNumber
      ? await prisma.user.findUnique({
        where: { phone: phoneNumber },
        select: { id: true },
      })
      : null;

    if (existingPhoneNumber) {
      const error = new Error("Phone Number already in use") as any;
      error.statusCode = 409;
      throw error;
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        userName,
      },
      select: { id: true },
    });

    if (existingUser) {
      const error = new Error("Username already exists") as any;
      error.statusCode = 409;
      throw error;
    }
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }

    if (age < 18) {
      const error = new Error(
        "You must be at least 18 years old to create an account",
      ) as any;
      error.statusCode = 400;
      throw error;
    }
    const passwordHash = await bcrypt.hash(password, 12);

    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          firstName,
          lastName,
          userName,
          email,
          accountNumber: generateMockAccountNumber(),
          phone: phoneNumber || null,
          passwordHash: passwordHash,
          dateOfBirth: dob,
          primaryGoal: primaryGoal || null,
        },
      });

      await tx.wallet.createMany({
        data: [
          { userId: user.id, type: "spend" },
          { userId: user.id, type: "savings" },
          { userId: user.id, type: "emergency" },
          { userId: user.id, type: "flex" },
        ],
      });

      return user;
    });

    sendWelcomeEmail(newUser.email, newUser.firstName).catch(console.error);

    const accessToken = jwt.sign(
      { id: newUser.id, email: newUser.email },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: "45m" },
    );

    const refreshToken = jwt.sign(
      { id: newUser.id, email: newUser.email },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: "7d" },
    );

    return {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      userName: newUser.userName,
      isSimulationMode: newUser.isSimulationMode,
      onboardingComplete: newUser.onboardingComplete,
      primaryGoal: newUser.primaryGoal,
      accessToken,
      refreshToken,
    };
  },

  async login(data: LoginInput) {
    const email = data.email.toLowerCase();
    const { password } = data;

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        userName: true,
        profilePicture: true,
        passwordHash: true,
        isSimulationMode: true,
        onboardingComplete: true,
        primaryGoal: true,
        transferPin: true,
        failedLoginAttempts: true,
        loginLockedUntil: true,
      },
    });
    if (!user) {
      const error = new Error("Invalid credentials") as any;
      error.statusCode = 401;
      throw error;
    }

    // Check if account is locked due to failed login attempts
    if (user.loginLockedUntil && user.loginLockedUntil > NOW()) {
      const minutesLeft = Math.ceil(
        (user.loginLockedUntil.getTime() - Date.now()) / (1000 * 60),
      );
      const error = new Error(
        `Account locked due to too many failed login attempts. Try again in ${minutesLeft} minutes.`,
      ) as any;
      error.statusCode = 429;
      throw error;
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      // Atomically increment attempt counter and conditionally set lockout
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: { increment: 1 },
          // Set lockout only when crossing the threshold
          loginLockedUntil: {
            set:
              user.failedLoginAttempts + 1 >= MAX_LOGIN_ATTEMPTS
                ? new Date(Date.now() + LOGIN_LOCKOUT_MINUTES * 60 * 1000)
                : null,
          },
        },
        select: { failedLoginAttempts: true, loginLockedUntil: true },
      });

      const newAttemptCount = updated.failedLoginAttempts;

      if (newAttemptCount >= MAX_LOGIN_ATTEMPTS) {
        const error = new Error(
          `Too many failed login attempts. Account locked for ${LOGIN_LOCKOUT_MINUTES} minutes. Try again later.`,
        ) as any;
        error.statusCode = 429;
        throw error;
      }

      const error = new Error(
        `Invalid credentials. ${MAX_LOGIN_ATTEMPTS - newAttemptCount} attempts remaining.`,
      ) as any;
      error.statusCode = 401;
      throw error;
    }

    // Password is valid - atomically reset counter and lockout if either was set
    if (user.failedLoginAttempts > 0 || user.loginLockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, loginLockedUntil: null },
      });
    }

    const accessToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: "45m" },
    );

    const refreshToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: "7d" },
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        userName: user.userName,
        profilePicture: user.profilePicture,
        isSimulationMode: user.isSimulationMode,
        onboardingComplete: user.onboardingComplete,
        primaryGoal: user.primaryGoal,
      },
      requiresPinSetup: !user.transferPin,
    };
  },

  async refresh(refreshToken: string) {
    let decoded: any;
    try {
      decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET!,
        { algorithms: ["HS256"] },
      ) as any;
    } catch {
      const error = new Error("Invalid or expired refresh token") as any;
      error.statusCode = 401;
      throw error;
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true },
    });
    if (!user) {
      const error = new Error("Invalid token") as any;
      error.statusCode = 401;
      throw error;
    }

    // Best-effort blacklist check. When Redis is unavailable we fail open:
    // a cache outage must never invalidate a valid refresh token.
    const isBlacklisted =
      (await safeRedis.get(`blacklist:${refreshToken}`)) !== null;
    if (isBlacklisted) {
      throw Object.assign(new Error("Token has been invalidated"), {
        statusCode: 401,
      });
    }

    // Rotate: blacklist old refresh token and issue a new one
    await safeRedis.setex(
      `blacklist:${refreshToken}`,
      7 * 24 * 60 * 60,
      "1",
    );

    const newRefreshToken = jwt.sign(
      { id: user.id, email: decoded.email },
      process.env.JWT_REFRESH_SECRET!,
      { expiresIn: "7d" },
    );

    const accessToken = jwt.sign(
      { id: user.id, email: decoded.email },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: "45m" },
    );

    return { accessToken, refreshToken: newRefreshToken };
  },

  async me(userId: string) {
    const cacheKey = CACHE_KEYS.userProfile(userId);
    const cached = await cache.get<object>(cacheKey);
    if (cached) return cached;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        userName: true,
        email: true,
        phone: true,
        kycTier: true,
        isSimulationMode: true,
        onboardingComplete: true,
        primaryGoal: true,
        createdAt: true,
        profilePicture: true,
        transferPin: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        country: true,
        accountNumber: true,
        bankName: true,
        accountName: true,
        showAccountModal: true,
      },
    });

    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    const result = {
      ...user,
      requiresPinSetup: !user.transferPin,
      transferPin: undefined,
    };

    await cache.set(cacheKey, result, TTL.USER_PROFILE);
    return result;
  },

  async lookupUser(type: string, value: string) {
    const cacheKey = CACHE_KEYS.userLookup(type, value);
    const cached = await cache.get<object>(cacheKey);
    if (cached) return cached;

    let user;
    switch (type) {
      case "account":
        user = await prisma.user.findUnique({
          where: { accountNumber: value },
          select: { id: true, firstName: true, lastName: true, userName: true },
        });
        break;
      case "phone":
        user = await prisma.user.findUnique({
          where: { phone: value },
          select: { id: true, firstName: true, lastName: true, userName: true },
        });
        break;
      case "username":
        user = await prisma.user.findFirst({
          where: { userName: { equals: value, mode: "insensitive" } },
          select: { id: true, firstName: true, lastName: true, userName: true },
        });
        break;
      default: {
        const error = new Error("Invalid search type") as any;
        error.statusCode = 400;
        throw error;
      }
    }

    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    await cache.set(cacheKey, user, TTL.LOOKUP);
    return user;
  },

  async updateGoal(userId: string, goal: string | null) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        primaryGoal: goal,
      },
      select: {
        id: true,
        onboardingComplete: true,
        primaryGoal: true,
      },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));
    return user;
  },

  async completeOnboarding(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        transferPin: true,
        primaryGoal: true,
        addressLine1: true,
        city: true,
        state: true,
      },
    });

    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    if (!user.transferPin) {
      const error = new Error(
        "Set up your transfer PIN before completing onboarding",
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    if (!user.primaryGoal) {
      const error = new Error(
        "Choose a primary goal before completing onboarding",
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    if (!user.addressLine1 || !user.city || !user.state) {
      const error = new Error(
        "Add your address before completing onboarding",
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { onboardingComplete: true },
      select: {
        id: true,
        onboardingComplete: true,
        primaryGoal: true,
      },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));
    return updated;
  },

  async setupPin(userId: string, pin: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { transferPin: true },
    });
    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    if (user.transferPin) {
      const error = new Error("PIN already set up") as any;
      error.statusCode = 400;
      throw error;
    }

    const hashedPin = await bcrypt.hash(pin, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { transferPin: hashedPin },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));
    return { success: true, message: "PIN set successfully" };
  },

  async changePin(userId: string, currentPin: string, newPin: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { transferPin: true },
    });
    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    if (!user.transferPin) {
      const error = new Error("PIN not set up") as any;
      error.statusCode = 403;
      throw error;
    }

    const isValid = await bcrypt.compare(currentPin, user.transferPin);
    if (!isValid) {
      const error = new Error("Current PIN is incorrect") as any;
      error.statusCode = 401;
      throw error;
    }

    const hashedPin = await bcrypt.hash(newPin, 10);
    await prisma.user.update({
      where: { id: userId },
      data: {
        transferPin: hashedPin,
        pinAttemptCount: 0,
        pinLockedUntil: null,
      },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));
    return { success: true, message: "PIN changed successfully" };
  },

  async forgotPassword(identifier: string) {
    const isEmail = identifier.includes("@");
    const user = await prisma.user.findUnique({
      where: isEmail
        ? { email: identifier.toLowerCase() }
        : { phone: identifier },
      select: { id: true, email: true, firstName: true, phone: true },
    });

    if (!user) {
      return {
        success: true,
        message: "If an account with that email exists, an OTP has been sent.",
      };
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    await cache.set(CACHE_KEYS.otpReset(identifier), otp, TTL.OTP);

    if (isEmail) {
      sendOtpEmail(user.email, otp, user.firstName).catch(console.error);
    } else {
      sendSMS(
        user.phone!,
        `Your PocketWise password reset OTP is: ${otp}. Valid for 10 minutes. Do not share this with anyone.`,
      ).catch((err) =>
        console.error(
          `[forgotPassword] SMS delivery failed for ${user.email}:`,
          err,
        ),
      );
    }

    // sendOtpEmail(user.email, otp, user.firstName).catch(console.error);

    return {
      success: true,
      message: "If an account with that email exists, an OTP has been sent.",
      channel: isEmail ? "email" : "sms",
    };
  },

  async verifyOtp(identifier: string, otp: string) {
    const isEmail = identifier.includes("@");
    const key = isEmail ? identifier.toLowerCase() : identifier;
    const otpKey = CACHE_KEYS.otpReset(key);
    const attemptsKey = `otp:attempts:reset:${key}`;
    const storedOtp = await cache.get<string>(otpKey);

    if (!storedOtp) {
      const error = new Error("Invalid or expired OTP") as any;
      error.statusCode = 400;
      throw error;
    }

    const allowed = await consumeOtpAttempt(attemptsKey, otpKey);
    if (!allowed) {
      const error = new Error("Too many attempts. Request a new OTP") as any;
      error.statusCode = 429;
      throw error;
    }

    if (!safeCompare(storedOtp, otp)) {
      const error = new Error("Invalid or expired OTP") as any;
      error.statusCode = 400;
      throw error;
    }

    await cache.del(otpKey);
    await redis.del(attemptsKey).catch(() => { });

    const resetToken = crypto.randomBytes(32).toString("hex");
    await cache.set(CACHE_KEYS.resetToken(key), resetToken, TTL.RESET_TOKEN);

    return { success: true, token: resetToken };
  },

  async resetPassword(
    identifier: string,
    token: string,
    newPassword: string,
    confirmPassword: string,
  ) {
    if (newPassword !== confirmPassword) {
      const error = new Error("Passwords do not match") as any;
      error.statusCode = 400;
      throw error;
    }

    const isEmail = identifier.includes("@");
    const key = isEmail ? identifier.toLowerCase() : identifier;
    const storedToken = await cache.get<string>(CACHE_KEYS.resetToken(key));

    if (!storedToken || storedToken !== token) {
      const error = new Error("Invalid or expired reset token") as any;
      error.statusCode = 400;
      throw error;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: isEmail ? { email: key } : { phone: identifier },
      data: {
        passwordHash,
        pinAttemptCount: 0,
        pinLockedUntil: null,
      },
    });

    await cache.del(CACHE_KEYS.resetToken(key));

    return { success: true, message: "Password reset successfully" };
  },

  async updateProfile(
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      userName?: string;
    },
  ) {
    const oldUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { userName: true, phone: true, accountNumber: true },
    });

    if (data.userName) {
      const existing = await prisma.user.findFirst({
        where: { userName: data.userName, id: { not: userId } },
      });
      if (existing) {
        const error = new Error("Username is already taken") as any;
        error.statusCode = 409;
        throw error;
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.userName !== undefined && { userName: data.userName }),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        userName: true,
        email: true,
        phone: true,
        kycTier: true,
        isSimulationMode: true,
        onboardingComplete: true,
        primaryGoal: true,
        profilePicture: true,
        createdAt: true,
      },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));

    if (oldUser?.userName) {
      await cache
        .del(CACHE_KEYS.userLookup("username", oldUser.userName))
        .catch(() => { });
    }
    if (oldUser?.phone) {
      await cache
        .del(CACHE_KEYS.userLookup("phone", oldUser.phone))
        .catch(() => { });
    }
    if (oldUser?.accountNumber) {
      await cache
        .del(CACHE_KEYS.userLookup("account", oldUser.accountNumber))
        .catch(() => { });
    }

    return { ...updated, requiresPinSetup: false };
  },

  async updateAddress(
    userId: string,
    data: {
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      postalCode?: string;
    },
  ) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2 ?? null,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode ?? null,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        userName: true,
        email: true,
        phone: true,
        kycTier: true,
        isSimulationMode: true,
        onboardingComplete: true,
        primaryGoal: true,
        createdAt: true,
        profilePicture: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        country: true,
        baasCustomerId: true,
      },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));

    // Best-effort: register the user with Anchor as an IndividualCustomer.
    // Must never fail the request — the address is already saved, and this can
    // be retried later. Anchor errors are logged, not surfaced to the client.
    try {
      if (!updated.baasCustomerId) {
        const anchorId = await createCustomer(userId, {
          firstName: updated.firstName,
          lastName: updated.lastName,
          email: updated.email,
          phoneNumber: formatNigerianPhone(updated.phone ?? ""),
          addressLine1: updated.addressLine1 ?? "",
          city: updated.city ?? "",
          state: (updated.state ?? "").toUpperCase(),
          postalCode: updated.postalCode ?? "",
        });

        if (anchorId) {
          await prisma.user.update({
            where: { id: userId },
            data: { baasCustomerId: anchorId },
          });
          await cache.del(CACHE_KEYS.userProfile(userId));
        }
      }
    } catch (error) {
      console.error(
        `[updateAddress] Anchor customer creation failed for user ${userId}:`,
        error,
      );
    }

    const { baasCustomerId: _baasCustomerId, ...publicUser } = updated;

    return { ...publicUser, requiresPinSetup: false };
  },

  async changePassword(
    userId: string,
    data: { currentPassword: string; newPassword: string },
  ) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true },
    });

    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    const isValid = await bcrypt.compare(
      data.currentPassword,
      user.passwordHash,
    );
    if (!isValid) {
      const error = new Error("Current password is incorrect") as any;
      error.statusCode = 401;
      throw error;
    }

    if (data.currentPassword === data.newPassword) {
      const error = new Error(
        "New password must be different from current password",
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    const passwordHash = await bcrypt.hash(data.newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));
    return { success: true, message: "Password changed successfully" };
  },

  async uploadAvatar(userId: string, image: string) {
    const { cloudinary } = await import("../lib/cloudinary.js");

    const result = await cloudinary.uploader.upload(image, {
      folder: "pocketwise/avatars",
    });

    await prisma.user.update({
      where: { id: userId },
      data: { profilePicture: result.secure_url },
    });

    await cache.del(CACHE_KEYS.userProfile(userId));
    return { profilePicture: result.secure_url };
  },

  async forgotPin(phone: string) {
    const user = await prisma.user.findUnique({
      where: { phone },
      select: { id: true, phone: true, firstName: true },
    });

    if (!user) {
      return {
        success: true,
        message:
          "If an account with that phone number exists, an OTP has been sent.",
      };
    }

    const otp = crypto.randomInt(100000, 999999).toString();

    await cache.set(CACHE_KEYS.pinOtpReset(phone), otp, TTL.OTP);

    sendSMS(
      user.phone!,
      `Your PocketWise PIN reset OTP is: ${otp}. Valid for 10 minutes. Do not share this with anyone.`,
    ).catch((err) =>
      console.error(`[forgotPin] SMS delivery failed for ${phone}:`, err),
    );

    return {
      success: true,
      message:
        "If an account with that phone number exists, an OTP has been sent.",
      channel: "sms",
    };
  },

  async verifyPinOtp(phone: string, otp: string) {
    const otpKey = CACHE_KEYS.pinOtpReset(phone);
    const attemptsKey = `otp:attempts:pin:${phone}`;
    const storedOtp = await cache.get<string>(otpKey);

    if (!storedOtp) {
      const error = new Error("Invalid or expired OTP") as any;
      error.statusCode = 400;
      throw error;
    }

    const allowed = await consumeOtpAttempt(attemptsKey, otpKey);
    if (!allowed) {
      const error = new Error("Too many attempts. Request a new OTP") as any;
      error.statusCode = 429;
      throw error;
    }

    if (!safeCompare(storedOtp, otp)) {
      const error = new Error("Invalid or expired OTP") as any;
      error.statusCode = 400;
      throw error;
    }

    await cache.del(otpKey);
    await redis.del(attemptsKey).catch(() => { });

    const resetToken = crypto.randomBytes(32).toString("hex");
    await cache.set(
      CACHE_KEYS.pinResetToken(phone),
      resetToken,
      TTL.RESET_TOKEN,
    );

    return { success: true, token: resetToken };
  },

  async resetPin(
    phone: string,
    token: string,
    newPin: string,
    confirmPin: string,
  ) {
    if (newPin !== confirmPin) {
      const error = new Error("PINs do not match") as any;
      error.statusCode = 400;
      throw error;
    }

    const storedToken = await cache.get<string>(
      CACHE_KEYS.pinResetToken(phone),
    );

    if (!storedToken || storedToken !== token) {
      const error = new Error("Invalid or expired reset token") as any;
      error.statusCode = 400;
      throw error;
    }

    const hashedPin = await bcrypt.hash(newPin, 10);
    await prisma.user.update({
      where: { phone },
      data: {
        transferPin: hashedPin,
        pinAttemptCount: 0,
        pinLockedUntil: null,
      },
    });

    await cache.del(CACHE_KEYS.pinResetToken(phone));

    return { success: true, message: "PIN reset successfully" };
  },

  async forgotPinByEmail(email: string) {
    const key = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: key },
      select: { email: true, firstName: true },
    });

    if (!user) {
      return {
        success: true,
        message: "If an account with that email exists, an OTP has been sent.",
      };
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    await cache.set(CACHE_KEYS.pinOtpResetEmail(key), otp, TTL.OTP);
    sendOtpEmail(user.email, otp, user.firstName, "pin").catch((error) =>
      console.error("[forgotPinByEmail] Email delivery failed:", error),
    );

    return {
      success: true,
      message: "If an account with that email exists, an OTP has been sent.",
    };
  },

  async verifyPinEmailOtp(email: string, otp: string) {
    const key = email.trim().toLowerCase();
    const otpKey = CACHE_KEYS.pinOtpResetEmail(key);
    const attemptsKey = `otp:attempts:pin-email:${key}`;
    const storedOtp = await cache.get<string>(otpKey);

    if (!storedOtp) {
      throw Object.assign(new Error("Invalid or expired OTP"), { statusCode: 400 });
    }

    const allowed = await consumeOtpAttempt(attemptsKey, otpKey);
    if (!allowed) {
      throw Object.assign(new Error("Too many attempts. Request a new OTP"), {
        statusCode: 429,
      });
    }

    if (!safeCompare(storedOtp, otp)) {
      throw Object.assign(new Error("Invalid or expired OTP"), { statusCode: 400 });
    }

    await cache.del(otpKey);
    await redis.del(attemptsKey).catch(() => {});

    const resetToken = crypto.randomBytes(32).toString("hex");
    await cache.set(CACHE_KEYS.pinResetTokenEmail(key), resetToken, TTL.RESET_TOKEN);
    return { success: true, token: resetToken };
  },

  async resetPinByEmail(
    email: string,
    token: string,
    newPin: string,
    confirmPin: string,
  ) {
    const key = email.trim().toLowerCase();
    if (newPin !== confirmPin) {
      throw Object.assign(new Error("PINs do not match"), { statusCode: 400 });
    }

    const storedToken = await cache.get<string>(CACHE_KEYS.pinResetTokenEmail(key));
    if (!storedToken || storedToken !== token) {
      throw Object.assign(new Error("Invalid or expired reset token"), {
        statusCode: 400,
      });
    }

    const hashedPin = await bcrypt.hash(newPin, 10);
    await prisma.user.update({
      where: { email: key },
      data: {
        transferPin: hashedPin,
        pinAttemptCount: 0,
        pinLockedUntil: null,
      },
    });
    await cache.del(CACHE_KEYS.pinResetTokenEmail(key));

    return { success: true, message: "PIN reset successfully" };
  },
};

export { authService };
