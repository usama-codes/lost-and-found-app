import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { validateAndNormalizeMobileNumber } from '@/lib/auth';
import { verifyOTP } from '@/lib/otp';
import { User } from '@/lib/models/User';

/**
 * Verify OTP and mark phone number as verified
 * POST /api/auth/verify-phone/verify-otp
 * Body: { phoneNumber: string, code: string }
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { phoneNumber, code } = body;

    if (!phoneNumber || !code) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Phone number and code are required' } },
        { status: 400 }
      );
    }

    // Validate and normalize phone number
    const validation = validateAndNormalizeMobileNumber(phoneNumber);
    if (!validation.valid || !validation.normalized) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: validation.error || 'Invalid phone number' } },
        { status: 400 }
      );
    }

    const normalizedPhone = validation.normalized;

    // Verify OTP
    const otpVerification = verifyOTP(normalizedPhone, code);
    if (!otpVerification.valid) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_OTP', message: otpVerification.error || 'Invalid verification code' } },
        { status: 400 }
      );
    }

    // Update user's phone number and verification status
    await dbConnect();
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      {
        whatsappNumber: normalizedPhone,
        whatsappNumberVerified: true,
      },
      { new: true }
    );

    if (!updatedUser) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        message: 'Phone number verified successfully',
        user: {
          id: updatedUser._id,
          email: updatedUser.email,
          name: updatedUser.name,
          role: updatedUser.role,
          whatsappNumber: updatedUser.whatsappNumber,
          whatsappNumberVerified: updatedUser.whatsappNumberVerified,
        },
      },
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to verify phone number' } },
      { status: 500 }
    );
  }
}

