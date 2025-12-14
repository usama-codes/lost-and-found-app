/**
 * OTP (One-Time Password) management for mobile number verification
 * In production, this should use Redis or a database for persistence
 */

interface OTPEntry {
  code: string;
  phoneNumber: string;
  expiresAt: number;
  attempts: number;
}

// In-memory store (use Redis in production)
const otpStore = new Map<string, OTPEntry>();

// OTP expiration time: 10 minutes
const OTP_EXPIRY_MS = 10 * 60 * 1000;
// Max attempts: 5
const MAX_ATTEMPTS = 5;
// OTP length: 6 digits
const OTP_LENGTH = 6;

/**
 * Generate a random 6-digit OTP
 */
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Store OTP for a phone number
 */
export function storeOTP(phoneNumber: string, code: string): void {
  otpStore.set(phoneNumber, {
    code,
    phoneNumber,
    expiresAt: Date.now() + OTP_EXPIRY_MS,
    attempts: 0,
  });

  // Clean up expired OTPs periodically
  cleanupExpiredOTPs();
}

/**
 * Verify OTP for a phone number
 */
export function verifyOTP(phoneNumber: string, code: string): { valid: boolean; error?: string } {
  const entry = otpStore.get(phoneNumber);

  if (!entry) {
    return { valid: false, error: 'OTP not found. Please request a new code.' };
  }

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phoneNumber);
    return { valid: false, error: 'OTP has expired. Please request a new code.' };
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(phoneNumber);
    return { valid: false, error: 'Too many failed attempts. Please request a new code.' };
  }

  if (entry.code !== code) {
    entry.attempts++;
    return { valid: false, error: 'Invalid OTP code. Please try again.' };
  }

  // OTP verified successfully, remove it
  otpStore.delete(phoneNumber);
  return { valid: true };
}

/**
 * Check if OTP exists for a phone number (for rate limiting)
 */
export function hasOTP(phoneNumber: string): boolean {
  const entry = otpStore.get(phoneNumber);
  if (!entry) return false;
  
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phoneNumber);
    return false;
  }
  
  return true;
}

/**
 * Clean up expired OTPs
 */
function cleanupExpiredOTPs(): void {
  const now = Date.now();
  for (const [phone, entry] of otpStore.entries()) {
    if (now > entry.expiresAt) {
      otpStore.delete(phone);
    }
  }
}

/**
 * Get remaining time for OTP (in seconds)
 */
export function getOTPRemainingTime(phoneNumber: string): number | null {
  const entry = otpStore.get(phoneNumber);
  if (!entry) return null;
  
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phoneNumber);
    return null;
  }
  
  return Math.ceil((entry.expiresAt - Date.now()) / 1000);
}

