import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { User } from '@/lib/models/User';
import { PendingSignup } from '@/lib/models/PendingSignup';
import { generateToken } from '@/lib/auth';

/**
 * Verify email address using token from email link
 * Creates the user account only after verification
 * GET /api/auth/verify-email?token=xxx
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Verification token is required' } },
        { status: 400 }
      );
    }

    await dbConnect();

    // Find pending signup with this token
    const pendingSignup = await PendingSignup.findOne({
      verificationToken: token,
      tokenExpiry: { $gt: new Date() }, // Token not expired
    });

    if (!pendingSignup) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_TOKEN', message: 'Invalid or expired verification token' } },
        { status: 400 }
      );
    }

    // Check if user already exists (shouldn't happen, but safety check)
    const existingUser = await User.findOne({ email: pendingSignup.email });
    if (existingUser) {
      // Delete pending signup since user already exists
      await PendingSignup.deleteOne({ _id: pendingSignup._id });
      return NextResponse.json(
        { success: false, error: { code: 'ALREADY_EXISTS', message: 'An account with this email already exists' } },
        { status: 409 }
      );
    }

    // Check if phone number is still available
    const existingPhone = await User.findOne({ whatsappNumber: pendingSignup.whatsappNumber });
    if (existingPhone) {
      // Delete pending signup since phone is taken
      await PendingSignup.deleteOne({ _id: pendingSignup._id });
      return NextResponse.json(
        { success: false, error: { code: 'PHONE_TAKEN', message: 'This phone number is already registered to another account' } },
        { status: 409 }
      );
    }

    // Create user account now that email is verified
    // Password is already hashed from pending signup, pre-save hook will detect it and skip re-hashing
    const user = await User.create({
      email: pendingSignup.email,
      password: pendingSignup.password, // Already hashed, pre-save hook will skip hashing
      name: pendingSignup.name,
      whatsappNumber: pendingSignup.whatsappNumber,
      whatsappNumberVerified: true, // Phone verification no longer required
      emailVerified: true, // Email is verified since they clicked the link
      role: 'user',
    });

    // Delete pending signup after successful account creation
    await PendingSignup.deleteOne({ _id: pendingSignup._id });

    // Generate token for automatic login
    const authToken = generateToken(user);

    return NextResponse.json({
      success: true,
      data: {
        message: 'Email verified successfully! Your account has been created.',
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
          whatsappNumber: user.whatsappNumber,
          whatsappNumberVerified: user.whatsappNumberVerified,
          emailVerified: user.emailVerified,
        },
        token: authToken,
      },
    });
  } catch (error) {
    console.error('Verify email error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to verify email and create account' } },
      { status: 500 }
    );
  }
}

