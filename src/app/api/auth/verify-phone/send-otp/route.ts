import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { validateAndNormalizeMobileNumber } from '@/lib/auth';
import { generateOTP, storeOTP, hasOTP, getOTPRemainingTime } from '@/lib/otp';

/**
 * Send OTP to phone number for verification
 * POST /api/auth/verify-phone/send-otp
 * Body: { phoneNumber: string }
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
    const { phoneNumber } = body;

    if (!phoneNumber) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Phone number is required' } },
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

    // Rate limiting: Check if OTP was recently sent
    if (hasOTP(normalizedPhone)) {
      const remaining = getOTPRemainingTime(normalizedPhone);
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'RATE_LIMIT', 
            message: `Please wait before requesting a new code. You can request a new code in ${remaining} seconds.` 
          } 
        },
        { status: 429 }
      );
    }

    // Generate and store OTP
    const otp = generateOTP();
    storeOTP(normalizedPhone, otp);

    // In production, send SMS via Twilio, AWS SNS, or similar service
    // For now, we'll return it in development (remove in production!)
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    if (isDevelopment) {
      console.log(`[DEV] OTP for ${normalizedPhone}: ${otp}`);
    }

    // TODO: Integrate with SMS service
    // Example with Twilio:
    // await twilioClient.messages.create({
    //   body: `Your verification code is: ${otp}. Valid for 10 minutes.`,
    //   to: normalizedPhone,
    //   from: process.env.TWILIO_PHONE_NUMBER,
    // });

    return NextResponse.json({
      success: true,
      data: {
        message: isDevelopment 
          ? `OTP sent! Check console for code: ${otp}` 
          : 'Verification code sent to your phone number',
        phoneNumber: normalizedPhone,
        // Only return OTP in development
        ...(isDevelopment && { otp }),
      },
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to send verification code' } },
      { status: 500 }
    );
  }
}

