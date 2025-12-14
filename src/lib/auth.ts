import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import dbConnect from './mongodb';
import { User, IUser } from './models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-me';

interface JwtPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
}

export function generateToken(user: IUser): string {
  const payload: JwtPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' } as jwt.SignOptions);
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(request: NextRequest): Promise<IUser | null> {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.substring(7);
  const payload = verifyToken(token);
  
  if (!payload) {
    return null;
  }
  
  await dbConnect();
  const user = await User.findById(payload.userId);
  
  return user;
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email);
}

export function isAllowedDomain(email: string): boolean {
  const allowedDomains = (process.env.ALLOWED_EMAIL_DOMAINS || 'student.nust.edu.pk').split(',');
  const domain = email.split('@')[1]?.toLowerCase();
  return allowedDomains.some(d => domain === d.toLowerCase().trim());
}

/**
 * Validates and normalizes Pakistani mobile numbers
 * Accepts formats: +92XXXXXXXXXX, 92XXXXXXXXXX, 0XXXXXXXXXX
 * Returns normalized format: +92XXXXXXXXXX
 */
export function validateAndNormalizeMobileNumber(phone: string): { valid: boolean; normalized?: string; error?: string } {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, error: 'Phone number is required' };
  }

  // Remove all spaces, dashes, and parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Check if it's a valid Pakistani mobile number
  // Pakistani mobile numbers: 10 digits starting with 3 (after country code)
  // Formats: +923001234567, 923001234567, 03001234567
  let normalized: string;

  if (cleaned.startsWith('+92')) {
    // Format: +923001234567
    normalized = cleaned;
  } else if (cleaned.startsWith('92') && cleaned.length === 12) {
    // Format: 923001234567
    normalized = '+' + cleaned;
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    // Format: 03001234567
    normalized = '+92' + cleaned.substring(1);
  } else {
    return { valid: false, error: 'Invalid phone number format. Use +92XXXXXXXXXX, 92XXXXXXXXXX, or 0XXXXXXXXXX' };
  }

  // Validate the number (should be +92 followed by 10 digits starting with 3)
  const numberPart = normalized.substring(3);
  if (numberPart.length !== 10) {
    return { valid: false, error: 'Phone number must be 10 digits after country code' };
  }

  if (!/^3\d{9}$/.test(numberPart)) {
    return { valid: false, error: 'Pakistani mobile numbers must start with 3' };
  }

  return { valid: true, normalized };
}

