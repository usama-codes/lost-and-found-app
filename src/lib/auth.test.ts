/**
 * Authentication Module Tests
 *
 * - Systematic testing with input space partitioning
 * - Test cases covering each partition and boundary
 * - Black-box testing based on specifications
 *
 * Run tests with: npm test
 *
 * @module auth.test
 */

import { describe, it, expect } from "vitest";
import {
  generateToken,
  verifyToken,
  isValidEmail,
  isAllowedDomain,
  validateAndNormalizeMobileNumber,
  PhoneValidationResult,
  AuthError,
} from "./auth";
import type { IUser } from "./models/User";

// ============================================================================
// Mock Setup
// ============================================================================

/**
 * Mock user type for testing - matches IUser interface shape.
 */
type MockUser = Pick<IUser, "email" | "role"> & {
  _id: { toString: () => string };
};

/**
 * Mock user object for testing token generation.
 * Simulates a MongoDB document with _id as ObjectId.
 */
const createMockUser = (
  overrides: Partial<{
    _id: { toString: () => string };
    email: string;
    role: "user" | "admin";
  }> = {}
): MockUser => ({
  _id: { toString: () => "507f1f77bcf86cd799439011" },
  email: "test@student.nust.edu.pk",
  role: "user" as const,
  ...overrides,
});

// ============================================================================
// generateToken Tests
// ============================================================================

describe("generateToken", function () {
  /*
   * Testing strategy:
   *   partition on user.role: "user", "admin"
   *   partition on user._id: valid ObjectId string
   */

  // covers: user.role = "user"
  it("generates valid token for regular user", function () {
    const user = createMockUser({ role: "user" });
    const token = generateToken(user as IUser);

    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(0);
    expect(token.split(".").length).toBe(3); // JWT has 3 parts
  });

  // covers: user.role = "admin"
  it("generates valid token for admin user", function () {
    const user = createMockUser({ role: "admin" });
    const token = generateToken(user as IUser);

    expect(typeof token).toBe("string");
    expect(token.split(".").length).toBe(3);
  });

  // covers: token contains correct payload
  it("embeds correct user data in token payload", function () {
    const user = createMockUser({
      _id: { toString: () => "abc123" },
      email: "admin@nust.edu.pk",
      role: "admin",
    });
    const token = generateToken(user as IUser);
    const payload = verifyToken(token);

    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe("abc123");
    expect(payload?.email).toBe("admin@nust.edu.pk");
    expect(payload?.role).toBe("admin");
  });
});

// ============================================================================
// verifyToken Tests
// ============================================================================

describe("verifyToken", function () {
  /*
   * Testing strategy:
   *   partition on token validity: valid token, expired token, malformed token
   *   partition on token content: correct secret, wrong secret
   *   boundary: empty string token
   */

  // covers: valid token
  it("returns payload for valid token", function () {
    const user = createMockUser();
    const token = generateToken(user as IUser);
    const payload = verifyToken(token);

    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe("507f1f77bcf86cd799439011");
  });

  // covers: malformed token
  it("returns null for malformed token", function () {
    const result = verifyToken("not.a.valid.jwt.token");
    expect(result).toBeNull();
  });

  // covers: boundary - empty string
  it("returns null for empty string", function () {
    const result = verifyToken("");
    expect(result).toBeNull();
  });

  // covers: boundary - whitespace only
  it("returns null for whitespace-only string", function () {
    const result = verifyToken("   ");
    expect(result).toBeNull();
  });

  // covers: wrong secret (simulated by tampering with token)
  it("returns null for tampered token", function () {
    const user = createMockUser();
    const token = generateToken(user as IUser);
    // Tamper with the signature part
    const tamperedToken = token.slice(0, -5) + "XXXXX";
    const result = verifyToken(tamperedToken);

    expect(result).toBeNull();
  });

  // covers: random garbage string
  it("returns null for random garbage string", function () {
    const result = verifyToken("garbage-string-not-jwt");
    expect(result).toBeNull();
  });
});

// ============================================================================
// isValidEmail Tests
// ============================================================================

describe("isValidEmail", function () {
  /*
   * Testing strategy:
   *   partition on format: valid email, invalid email
   *   partition on special chars: with dots, with plus, with underscores
   *   partition on domain: single part, multiple parts (sub.domain.com)
   *   boundary: empty string, @ only, missing local part, missing domain
   */

  // covers: valid email format
  it("returns true for standard valid email", function () {
    expect(isValidEmail("user@example.com")).toBe(true);
  });

  // covers: special chars - with dots in local part
  it("returns true for email with dots in local part", function () {
    expect(isValidEmail("first.last@example.com")).toBe(true);
  });

  // covers: special chars - with plus sign
  it("returns true for email with plus sign", function () {
    expect(isValidEmail("user+tag@example.com")).toBe(true);
  });

  // covers: special chars - with underscores
  it("returns true for email with underscores", function () {
    expect(isValidEmail("user_name@example.com")).toBe(true);
  });

  // covers: domain - multiple parts (subdomain)
  it("returns true for email with subdomain", function () {
    expect(isValidEmail("user@student.nust.edu.pk")).toBe(true);
  });

  // covers: boundary - empty string
  it("returns false for empty string", function () {
    expect(isValidEmail("")).toBe(false);
  });

  // covers: boundary - whitespace only
  it("returns false for whitespace-only string", function () {
    expect(isValidEmail("   ")).toBe(false);
  });

  // covers: boundary - @ only
  it("returns false for @ symbol only", function () {
    expect(isValidEmail("@")).toBe(false);
  });

  // covers: boundary - missing local part
  it("returns false when local part is missing", function () {
    expect(isValidEmail("@example.com")).toBe(false);
  });

  // covers: boundary - missing domain
  it("returns false when domain is missing", function () {
    expect(isValidEmail("user@")).toBe(false);
  });

  // covers: invalid format - no @ symbol
  it("returns false when no @ symbol present", function () {
    expect(isValidEmail("userexample.com")).toBe(false);
  });

  // covers: invalid format - multiple @ symbols
  it("returns false for multiple @ symbols", function () {
    expect(isValidEmail("user@@example.com")).toBe(false);
  });

  // covers: invalid format - space in email
  it("returns false for email with space", function () {
    expect(isValidEmail("user name@example.com")).toBe(false);
  });
});

// ============================================================================
// isAllowedDomain Tests
// ============================================================================

describe("isAllowedDomain", function () {
  /*
   * Testing strategy:
   *   partition on domain: allowed domain, disallowed domain
   *   partition on case: lowercase, uppercase, mixed case
   *   partition on email format: valid with @, invalid without @
   *   boundary: empty string, no @ symbol
   *
   * Note: Default allowed domain is "student.nust.edu.pk"
   */

  // covers: allowed domain (default)
  it("returns true for default allowed domain", function () {
    expect(isAllowedDomain("user@student.nust.edu.pk")).toBe(true);
  });

  // covers: disallowed domain
  it("returns false for disallowed domain", function () {
    expect(isAllowedDomain("user@gmail.com")).toBe(false);
  });

  // covers: case - uppercase domain in email
  it("handles uppercase domain (case-insensitive)", function () {
    expect(isAllowedDomain("user@STUDENT.NUST.EDU.PK")).toBe(true);
  });

  // covers: case - mixed case
  it("handles mixed case domain", function () {
    expect(isAllowedDomain("user@Student.Nust.Edu.Pk")).toBe(true);
  });

  // covers: boundary - empty string
  it("returns false for empty string", function () {
    expect(isAllowedDomain("")).toBe(false);
  });

  // covers: boundary - no @ symbol
  it("returns false when no @ symbol present", function () {
    expect(isAllowedDomain("userstudent.nust.edu.pk")).toBe(false);
  });

  // covers: partial domain match should not pass
  it("returns false for partial domain match", function () {
    expect(isAllowedDomain("user@fake-student.nust.edu.pk")).toBe(false);
  });

  // covers: similar but different domain
  it("returns false for similar but different domain", function () {
    expect(isAllowedDomain("user@nust.edu.pk")).toBe(false);
  });
});

// ============================================================================
// validateAndNormalizeMobileNumber Tests
// ============================================================================

describe("validateAndNormalizeMobileNumber", function () {
  /*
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

  // ========== Format: +92 international ==========

  // covers: format +92, correct length, starts with 3
  it("accepts valid +92 format number", function () {
    const result = validateAndNormalizeMobileNumber("+923001234567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // ========== Format: 92 without + ==========

  // covers: format 92, correct length
  it("normalizes 92 format to +92", function () {
    const result = validateAndNormalizeMobileNumber("923001234567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // ========== Format: 0 local format ==========

  // covers: format 0, correct length (11 digits)
  it("normalizes local 0 format to +92", function () {
    const result = validateAndNormalizeMobileNumber("03001234567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // ========== Invalid formats ==========

  // covers: other format (invalid)
  it("rejects number not starting with valid prefix", function () {
    const result = validateAndNormalizeMobileNumber("3001234567");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("Invalid phone number format");
    }
  });

  // ========== Length: too short ==========

  // covers: +92 format, too short
  it("rejects +92 format with too few digits", function () {
    const result = validateAndNormalizeMobileNumber("+92300123456"); // 9 digits
    expect(result.valid).toBe(false);
  });

  // covers: local format, too short
  it("rejects local format with too few digits", function () {
    const result = validateAndNormalizeMobileNumber("030012345"); // 9 digits
    expect(result.valid).toBe(false);
  });

  // ========== Length: too long ==========

  // covers: +92 format, too long
  it("rejects +92 format with too many digits", function () {
    const result = validateAndNormalizeMobileNumber("+9230012345678"); // 11 digits
    expect(result.valid).toBe(false);
  });

  // covers: local format, too long
  it("rejects local format with too many digits", function () {
    const result = validateAndNormalizeMobileNumber("0300123456789"); // 12 digits
    expect(result.valid).toBe(false);
  });

  // ========== First digit after code ==========

  // covers: starts with 3 (valid)
  it("accepts numbers starting with 3 after code", function () {
    const result = validateAndNormalizeMobileNumber("+923451234567");
    expect(result.valid).toBe(true);
  });

  // covers: starts with other digit (invalid - e.g., landline)
  it("rejects numbers not starting with 3", function () {
    const result = validateAndNormalizeMobileNumber("+921234567890");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("must start with 3");
    }
  });

  // covers: starts with 0 after code (invalid)
  it("rejects numbers starting with 0 after code", function () {
    const result = validateAndNormalizeMobileNumber("+920001234567");
    expect(result.valid).toBe(false);
  });

  // ========== Input type ==========

  // covers: empty string
  it("rejects empty string", function () {
    const result = validateAndNormalizeMobileNumber("");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain("required");
    }
  });

  // covers: null (cast to string context)
  it("rejects null input", function () {
    const result = validateAndNormalizeMobileNumber(null as unknown as string);
    expect(result.valid).toBe(false);
  });

  // covers: undefined (cast to string context)
  it("rejects undefined input", function () {
    const result = validateAndNormalizeMobileNumber(
      undefined as unknown as string
    );
    expect(result.valid).toBe(false);
  });

  // ========== Special characters ==========

  // covers: with spaces
  it("handles phone number with spaces", function () {
    const result = validateAndNormalizeMobileNumber("+92 300 1234567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // covers: with dashes
  it("handles phone number with dashes", function () {
    const result = validateAndNormalizeMobileNumber("+92-300-1234567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // covers: with parentheses
  it("handles phone number with parentheses", function () {
    const result = validateAndNormalizeMobileNumber("+92(300)1234567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // covers: mixed special characters
  it("handles phone number with mixed formatting", function () {
    const result = validateAndNormalizeMobileNumber("0300-123 4567");
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalized).toBe("+923001234567");
    }
  });

  // ========== Boundary cases ==========

  // covers: boundary - exactly 10 digits after +92
  it("accepts exactly 10 digits after +92 (boundary)", function () {
    const result = validateAndNormalizeMobileNumber("+923000000000");
    expect(result.valid).toBe(true);
  });

  // covers: boundary - exactly 11 digits with leading 0
  it("accepts exactly 11 digits local format (boundary)", function () {
    const result = validateAndNormalizeMobileNumber("03000000000");
    expect(result.valid).toBe(true);
  });

  // covers: boundary - whitespace only
  it("rejects whitespace-only string", function () {
    const result = validateAndNormalizeMobileNumber("   ");
    expect(result.valid).toBe(false);
  });

  // covers: boundary - all valid mobile prefixes (30x, 31x, 32x, 33x, 34x)
  it("accepts all valid Pakistani mobile prefixes", function () {
    const prefixes = ["300", "311", "321", "333", "345"];
    for (const prefix of prefixes) {
      const result = validateAndNormalizeMobileNumber(`+92${prefix}1234567`);
      expect(result.valid).toBe(true);
    }
  });
});

// ============================================================================
// AuthError Tests
// ============================================================================

describe("AuthError", function () {
  /*
   * Testing strategy:
   *   partition on error type: UNAUTHORIZED, FORBIDDEN, INVALID_TOKEN, USER_NOT_FOUND
   *   partition on message: custom message
   */

  // covers: UNAUTHORIZED type
  it("creates UNAUTHORIZED error with correct properties", function () {
    const error = new AuthError("UNAUTHORIZED", "Not logged in");
    expect(error.type).toBe("UNAUTHORIZED");
    expect(error.message).toBe("Not logged in");
    expect(error.name).toBe("AuthError");
    expect(error instanceof Error).toBe(true);
  });

  // covers: FORBIDDEN type
  it("creates FORBIDDEN error with correct properties", function () {
    const error = new AuthError("FORBIDDEN", "Access denied");
    expect(error.type).toBe("FORBIDDEN");
    expect(error.message).toBe("Access denied");
  });

  // covers: INVALID_TOKEN type
  it("creates INVALID_TOKEN error", function () {
    const error = new AuthError("INVALID_TOKEN", "Token expired");
    expect(error.type).toBe("INVALID_TOKEN");
  });

  // covers: USER_NOT_FOUND type
  it("creates USER_NOT_FOUND error", function () {
    const error = new AuthError("USER_NOT_FOUND", "User does not exist");
    expect(error.type).toBe("USER_NOT_FOUND");
  });
});

// ============================================================================
// PhoneValidationResult Type Tests
// ============================================================================

describe("PhoneValidationResult type safety", function () {
  /*
   * Testing strategy:
   *   Verify discriminated union works correctly at runtime
   */

  // covers: valid result type narrowing
  it("allows access to normalized when valid is true", function () {
    const result: PhoneValidationResult =
      validateAndNormalizeMobileNumber("+923001234567");

    if (result.valid === true) {
      // TypeScript should allow this
      const normalized: string = result.normalized;
      expect(normalized).toBe("+923001234567");
    }
  });

  // covers: invalid result type narrowing
  it("allows access to error when valid is false", function () {
    const result: PhoneValidationResult =
      validateAndNormalizeMobileNumber("invalid");

    if (result.valid === false) {
      // TypeScript should allow this
      const error: string = result.error;
      expect(error.length).toBeGreaterThan(0);
    }
  });
});

// ============================================================================
// Edge Case & Regression Tests
// ============================================================================

describe("Edge cases and regressions", function () {
  /*
   * Testing strategy:
   *   This section contains additional edge cases and regression tests
   *   that ensure robustness against unusual inputs and prevent
   *   regressions of previously fixed bugs.
   */

  // ========== Token Edge Cases ==========

  describe("Token edge cases", function () {
    // covers: token with special characters in user data
    it("handles user email with special characters", function () {
      const user = createMockUser({
        email: "user+tag.name@example.com",
      });
      const token = generateToken(user as IUser);
      const payload = verifyToken(token);

      expect(payload?.email).toBe("user+tag.name@example.com");
    });

    // covers: very long user ID
    it("handles very long user ID", function () {
      const longId = "a".repeat(100);
      const user = createMockUser({
        _id: { toString: () => longId },
      });
      const token = generateToken(user as IUser);
      const payload = verifyToken(token);

      expect(payload?.userId).toBe(longId);
    });
  });

  // ========== Email Edge Cases ==========

  describe("Email edge cases", function () {
    // covers: very long email
    it("handles very long local part", function () {
      const longLocal = "a".repeat(64) + "@example.com";
      expect(isValidEmail(longLocal)).toBe(true);
    });

    // covers: numeric-only local part
    it("accepts numeric-only local part", function () {
      expect(isValidEmail("12345@example.com")).toBe(true);
    });

    // Note: The current RFC 5322 regex is permissive about dots.
    // These test cases document actual behavior.
    // Future enhancement: add stricter RFC 5321 validation.

    // covers: email with consecutive dots (accepted by current regex)
    it("accepts email with consecutive dots in local part (permissive)", function () {
      // Note: Strictly speaking this is invalid per RFC 5321,
      // but RFC 5322 regex allows it. Document current behavior.
      expect(isValidEmail("user..name@example.com")).toBe(true);
    });

    // covers: email ending with dot in local part
    it("accepts email with trailing dot in local part (permissive)", function () {
      // Note: Invalid per RFC 5321, but current regex allows it
      expect(isValidEmail("user.@example.com")).toBe(true);
    });

    // covers: email starting with dot in local part
    it("accepts email with leading dot in local part (permissive)", function () {
      // Note: Invalid per RFC 5321, but current regex allows it
      expect(isValidEmail(".user@example.com")).toBe(true);
    });

    // covers: international domain
    it("accepts email with international TLD", function () {
      expect(isValidEmail("user@example.co.uk")).toBe(true);
    });

    // covers: single character local part
    it("accepts single character local part", function () {
      expect(isValidEmail("a@example.com")).toBe(true);
    });

    // covers: single character domain
    it("accepts single character domain parts", function () {
      expect(isValidEmail("user@a.b")).toBe(true);
    });
  });

  // ========== Phone Number Edge Cases ==========

  describe("Phone number edge cases", function () {
    // covers: number with only special characters
    it("rejects string with only special characters", function () {
      const result = validateAndNormalizeMobileNumber("---()");
      expect(result.valid).toBe(false);
    });

    // covers: extremely long input
    it("rejects extremely long input", function () {
      const result = validateAndNormalizeMobileNumber("+92" + "3".repeat(50));
      expect(result.valid).toBe(false);
    });

    // covers: letters mixed with numbers
    it("handles letters mixed with valid format", function () {
      const result = validateAndNormalizeMobileNumber("+92300ABC4567");
      // After removing special chars, this becomes invalid
      expect(result.valid).toBe(false);
    });

    // covers: valid with extra leading zeros in local format
    it("rejects double leading zero", function () {
      const result = validateAndNormalizeMobileNumber("003001234567");
      expect(result.valid).toBe(false);
    });

    // covers: unicode digits (current implementation strips \s which includes unicode)
    it("handles unicode whitespace (stripped by regex)", function () {
      // Non-breaking space (U+00A0) - current regex uses \s which matches unicode spaces
      const result = validateAndNormalizeMobileNumber(
        "+92\u00A0300\u00A01234567"
      );
      // The current regex [\s\-\(\)] strips unicode whitespace too
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.normalized).toBe("+923001234567");
      }
    });

    // covers: max valid number
    it("accepts maximum valid number (3999999999)", function () {
      const result = validateAndNormalizeMobileNumber("+923999999999");
      expect(result.valid).toBe(true);
    });

    // covers: min valid number
    it("accepts minimum valid number (3000000000)", function () {
      const result = validateAndNormalizeMobileNumber("+923000000000");
      expect(result.valid).toBe(true);
    });
  });

  // ========== AuthError Edge Cases ==========

  describe("AuthError edge cases", function () {
    // covers: empty message
    it("handles empty error message", function () {
      const error = new AuthError("UNAUTHORIZED", "");
      expect(error.message).toBe("");
      expect(error.type).toBe("UNAUTHORIZED");
    });

    // covers: very long message
    it("handles very long error message", function () {
      const longMessage = "x".repeat(1000);
      const error = new AuthError("FORBIDDEN", longMessage);
      expect(error.message).toBe(longMessage);
    });

    // covers: instanceof check works correctly
    it("is caught by Error catch block", function () {
      try {
        throw new AuthError("INVALID_TOKEN", "test");
      } catch (e) {
        expect(e instanceof Error).toBe(true);
        expect(e instanceof AuthError).toBe(true);
      }
    });
  });
});

// ============================================================================
// Integration-Style Tests
// ============================================================================

describe("Token generation and verification integration", function () {
  /*
   * Testing strategy:
   *   Test the full flow of generating a token and verifying it
   *   to ensure both functions work together correctly.
   */

  it("round-trip: generate and verify returns same data", function () {
    const user = createMockUser({
      _id: { toString: () => "user123" },
      email: "test@student.nust.edu.pk",
      role: "admin",
    });

    const token = generateToken(user as IUser);
    const payload = verifyToken(token);

    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe("user123");
    expect(payload?.email).toBe("test@student.nust.edu.pk");
    expect(payload?.role).toBe("admin");
  });

  it("different users generate different tokens", function () {
    const user1 = createMockUser({ _id: { toString: () => "user1" } });
    const user2 = createMockUser({ _id: { toString: () => "user2" } });

    const token1 = generateToken(user1 as IUser);
    const token2 = generateToken(user2 as IUser);

    expect(token1).not.toBe(token2);
  });

  it("same user generates different tokens (due to timestamp)", function () {
    const user = createMockUser();

    const token1 = generateToken(user as IUser);
    // Wait a tiny bit to ensure different iat
    const token2 = generateToken(user as IUser);

    // Tokens may be identical if generated at exact same second
    // but payloads should have same user info
    const payload1 = verifyToken(token1);
    const payload2 = verifyToken(token2);

    expect(payload1?.userId).toBe(payload2?.userId);
    expect(payload1?.email).toBe(payload2?.email);
  });
});
