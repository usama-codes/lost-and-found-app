import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { getCurrentUser } from '@/lib/auth';
import { validateAndNormalizeMobileNumber } from '@/lib/auth';
import { User } from '@/lib/models/User';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
          whatsappNumber: user.whatsappNumber,
          whatsappNumberVerified: user.whatsappNumberVerified,
          emailVerified: user.emailVerified,
        },
      },
    });
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get user' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, whatsappNumber } = body;

    if (name !== undefined) user.name = name;
    
    if (whatsappNumber !== undefined) {
      // Validate and normalize phone number
      const phoneValidation = validateAndNormalizeMobileNumber(whatsappNumber);
      if (!phoneValidation.valid || !phoneValidation.normalized) {
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_PHONE', message: phoneValidation.error || 'Invalid phone number format' } },
          { status: 400 }
        );
      }

      const normalizedPhone = phoneValidation.normalized;

      // Check if phone number is already in use by another user
      await dbConnect();
      const existingPhone = await User.findOne({ 
        whatsappNumber: normalizedPhone,
        _id: { $ne: user._id }
      });
      
      if (existingPhone) {
        return NextResponse.json(
          { success: false, error: { code: 'DUPLICATE_PHONE', message: 'This phone number is already registered to another account' } },
          { status: 409 }
        );
      }

      // If phone number changed, mark as unverified
      if (user.whatsappNumber !== normalizedPhone) {
        user.whatsappNumber = normalizedPhone;
        user.whatsappNumberVerified = false;
      }
    }

    await user.save();

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
          whatsappNumber: user.whatsappNumber,
          whatsappNumberVerified: user.whatsappNumberVerified,
          emailVerified: user.emailVerified,
        },
      },
    });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to update profile' } },
      { status: 500 }
    );
  }
}

