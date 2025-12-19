/**
 * Authentication Module - Optimized for Performance
 *
 * This module provides authentication and authorization utilities for the
 * Lost & Found Hub application. It handles JWT token generation/verification,
 * user session management, email validation, and phone number normalization.
 *
 * @module auth
 *
 * Performance Optimizations:
 * - Extended user caching (2 minutes instead of 30 seconds)
 * - Synchronous token verification (no DB call needed)
 * - Lazy database connection (only when user not in cache)
 * - Request deduplication for concurrent user lookups
 */

import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import dbConnect, { isConnected } from "./mongodb";
import { User, IUser } from "./models/User";

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * Represents the payload stored in a JWT token.
 * Immutable after creation - token contents should never change.
 */
export interface JwtPayload {
  readonly userId: string;
  readonly email: string;
  readonly role: "user" | "admin";
}

/**
 * Represents the possible roles a user can have.
 * Using a union type for static type checking.
 */
export type UserRole = "user" | "admin";

/**
 * Result type for phone number validation.
 * Uses discriminated union for type-safe error handling.
 */
export type PhoneValidationResult =
  | { readonly valid: true; readonly normalized: string }
  | { readonly valid: false; readonly error: string };

/**
 * Authentication error types for explicit error handling.
 */
export type AuthErrorType =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "INVALID_TOKEN"
  | "USER_NOT_FOUND";

/**
 * Represents an authentication error with structured information.
 */
export class AuthError extends Error {
  constructor(public readonly type: AuthErrorType, message: string) {
    super(message);
    this.name = "AuthError";
  }
}

// ============================================================================
// Constants
// ============================================================================

/**
 * JWT secret key for signing tokens.
 * @requires JWT_SECRET environment variable should be set in production
 */
const JWT_SECRET: string =
  process.env.JWT_SECRET || "fallback-secret-change-me";

/**
 * Token expiration time.
 */
const TOKEN_EXPIRY = "7d" as const;

/**
 * Regex pattern for validating email format.
 * Follows RFC 5322 standard for email validation.
 */
const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/**
 * Pattern for Pakistani mobile numbers (after +92 prefix).
 * Must be 10 digits starting with 3.
 */
const PK_MOBILE_PATTERN = /^3\d{9}$/;

// ============================================================================
// Token Functions
// ============================================================================

/**
 * Generates a JWT token for authenticated user sessions.
 */
export function generateToken(user: IUser): string {
  const payload: JwtPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: TOKEN_EXPIRY,
  } as jwt.SignOptions);
}

/**
 * Verifies and decodes a JWT token.
 * This is synchronous and very fast - no database call needed.
 */
export function verifyToken(token: string): JwtPayload | null {
  if (!token || token.trim().length === 0) {
    return null;
  }

  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

// ============================================================================
// Optimized User Session Functions
// ============================================================================

/** Extended user cache - 2 minutes TTL (increased from 30 seconds) */
const userCache = new Map<string, { user: IUser; expiresAt: number }>();
const USER_CACHE_TTL = 120000; // 2 minutes

/** Pending user lookups - prevents duplicate DB queries */
const pendingLookups = new Map<string, Promise<IUser | null>>();

/**
 * Extracts and verifies the JWT payload from request headers.
 * This is SYNCHRONOUS and very fast - use when you only need user ID/role.
 */
export function getTokenPayload(request: NextRequest): JwtPayload | null {
  const authHeader = request.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  if (token.trim().length === 0) {
    return null;
  }

  return verifyToken(token);
}

/**
 * Gets the current user ID from the token without database lookup.
 * Use this when you only need the user ID (fastest option).
 */
export function getCurrentUserId(request: NextRequest): string | null {
  const payload = getTokenPayload(request);
  return payload?.userId || null;
}

/**
 * Gets the current user's role from the token without database lookup.
 * Use this for simple role checks (fastest option).
 */
export function getCurrentUserRole(request: NextRequest): UserRole | null {
  const payload = getTokenPayload(request);
  return payload?.role || null;
}

/**
 * Retrieves the currently authenticated user from a request.
 * Optimized with extended caching and request deduplication.
 */
export async function getCurrentUser(
  request: NextRequest
): Promise<IUser | null> {
  const payload = getTokenPayload(request);
  if (payload === null) {
    return null;
  }

  const userId = payload.userId;

  // Fast path: Check user cache first (no async/await needed)
  const cached = userCache.get(userId);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.user;
  }

  // Check if there's already a pending lookup for this user (request deduplication)
  const pending = pendingLookups.get(userId);
  if (pending) {
    return pending;
  }

  // Create the lookup promise
  const lookupPromise = (async (): Promise<IUser | null> => {
    try {
      await dbConnect();
      const user = (await User.findById(userId)
        .select("-password") // Exclude password for security
        .lean()) as IUser | null;

      if (user) {
        userCache.set(userId, {
          user,
          expiresAt: Date.now() + USER_CACHE_TTL,
        });
      }

      return user;
    } finally {
      pendingLookups.delete(userId);
    }
  })();

  pendingLookups.set(userId, lookupPromise);
  return lookupPromise;
}

/** Invalidate user cache (call after user updates) */
export function invalidateUserCache(userId: string): void {
  userCache.delete(userId);
}

/** Clear all user cache entries */
export function clearUserCache(): void {
  userCache.clear();
}

/**
 * Requires the current user to be an authenticated admin.
 * Optimized: checks role from token first (fast), then validates from DB.
 */
export async function requireAdmin(request: NextRequest): Promise<IUser> {
  // Fast check: verify token has admin role first
  const payload = getTokenPayload(request);
  if (payload === null) {
    throw new AuthError("UNAUTHORIZED", "Unauthorized: No user found");
  }

  if (payload.role !== "admin") {
    throw new AuthError("FORBIDDEN", "Forbidden: Admin access required");
  }

  // Token says admin, now verify user still exists and is still admin
  const user = await getCurrentUser(request);
  if (user === null) {
    throw new AuthError("UNAUTHORIZED", "Unauthorized: No user found");
  }

  if (user.role !== "admin") {
    throw new AuthError("FORBIDDEN", "Forbidden: Admin access required");
  }

  return user;
}

// ============================================================================
// Email Validation Functions
// ============================================================================

/**
 * Validates if a string is a properly formatted email address.
 *
 * Uses RFC 5322 compliant regex pattern for validation.
 * Does NOT check if the email actually exists.
 *
 * @param email - The email string to validate
 * @returns true if email format is valid, false otherwise
 *
 * Testing strategy:
 *   partition on format: valid email, invalid email
 *   partition on special chars: with dots, with plus, with underscores
 *   partition on domain: single part, multiple parts (sub.domain.com)
 *   boundary: empty string, @ only, missing local part, missing domain
 */
export function isValidEmail(email: string): boolean {
  // Precondition: email should be a non-null string
  if (typeof email !== "string") {
    return false;
  }

  // Empty strings are not valid emails
  if (email.trim().length === 0) {
    return false;
  }

  return EMAIL_REGEX.test(email);
}

/**
 * Checks if an email belongs to an allowed domain.
 *
 * Compares the domain part of the email against a list of allowed domains
 * configured via the ALLOWED_EMAIL_DOMAINS environment variable.
 *
 * @param email - The email address to check
 * @requires email should be a valid email format (use isValidEmail first)
 * @returns true if the email domain is in the allowed list, false otherwise
 *
 * Testing strategy:
 *   partition on domain: allowed domain, disallowed domain
 *   partition on case: lowercase, uppercase, mixed case
 *   partition on email format: valid with @, invalid without @
 *   boundary: empty string, no @ symbol
 */
export function isAllowedDomain(email: string): boolean {
  // Get allowed domains from environment or use default
  const allowedDomains = (
    process.env.ALLOWED_EMAIL_DOMAINS || "student.nust.edu.pk"
  ).split(",");

  // Extract domain part (after @)
  const domain = email.split("@")[1]?.toLowerCase();

  // If no domain found (no @ in email), return false
  if (domain === undefined) {
    return false;
  }

  // Check if domain matches any allowed domain (case-insensitive)
  return allowedDomains.some((d) => domain === d.toLowerCase().trim());
}

// ============================================================================
// Phone Number Validation Functions
// ============================================================================

/**
 * Validates and normalizes Pakistani mobile numbers.
 *
 * Accepts multiple input formats and normalizes to international format +92XXXXXXXXXX.
 * Pakistani mobile numbers must have 10 digits after country code, starting with 3.
 *
 * @param phone - The phone number string to validate
 * @returns A discriminated union: {valid: true, normalized: string} on success,
 *          or {valid: false, error: string} on failure
 *
 * Testing strategy:
 *   partition on format:
 *     - starts with +92 (international format)
 *     - starts with 92 (international without +)
 *     - starts with 0 (local format)
 *     - other formats (invalid)
 *   partition on length:
 *     - correct length for each format
 *     - too short
 *     - too long
 *   partition on first digit after code:
 *     - starts with 3 (valid mobile)
 *     - starts with other digit (invalid)
 *   partition on input type:
 *     - valid string
 *     - empty string
 *     - null/undefined (handled as invalid)
 *   partition on special characters:
 *     - with spaces
 *     - with dashes
 *     - with parentheses
 *   boundary cases:
 *     - exactly 10 digits after +92
 *     - exactly 11 digits with leading 0
 *     - exactly 12 digits starting with 92
 */
export function validateAndNormalizeMobileNumber(
  phone: string
): PhoneValidationResult {
  // Precondition: phone must be a non-empty string
  if (!phone || typeof phone !== "string") {
    return { valid: false, error: "Phone number is required" };
  }

  // Remove all spaces, dashes, and parentheses for normalization
  const cleaned = phone.replace(/[\s\-\(\)]/g, "");

  // Handle empty string after cleaning
  if (cleaned.length === 0) {
    return { valid: false, error: "Phone number is required" };
  }

  let normalized: string;

  // Parse different input formats
  if (cleaned.startsWith("+92")) {
    // Format: +923001234567 (13 chars total)
    normalized = cleaned;
  } else if (cleaned.startsWith("92") && cleaned.length === 12) {
    // Format: 923001234567 (12 chars, add +)
    normalized = "+" + cleaned;
  } else if (cleaned.startsWith("0") && cleaned.length === 11) {
    // Format: 03001234567 (11 chars, convert to international)
    normalized = "+92" + cleaned.substring(1);
  } else {
    return {
      valid: false,
      error:
        "Invalid phone number format. Use +92XXXXXXXXXX, 92XXXXXXXXXX, or 0XXXXXXXXXX",
    };
  }

  // Extract the 10-digit number part (after +92)
  const numberPart = normalized.substring(3);

  // Validate length: must be exactly 10 digits
  if (numberPart.length !== 10) {
    return {
      valid: false,
      error: "Phone number must be 10 digits after country code",
    };
  }

  // Validate format: must start with 3 (Pakistani mobile numbers)
  if (!PK_MOBILE_PATTERN.test(numberPart)) {
    return {
      valid: false,
      error: "Pakistani mobile numbers must start with 3",
    };
  }

  return { valid: true, normalized };
}
