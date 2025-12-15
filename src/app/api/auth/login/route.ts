import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { User } from '@/lib/models/User';
import { generateToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_JSON', message: 'Invalid JSON in request body' } },
        { status: 400 }
      );
    }
    
    const { email, password } = body;

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Email and password are required' } },
        { status: 400 }
      );
    }

    try {
    await dbConnect();
    } catch (dbError) {
      console.error('Database connection error:', dbError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Database connection failed. Please try again later.' } },
        { status: 500 }
      );
    }

    // Find user
    let user;
    try {
      user = await User.findOne({ email: email.toLowerCase() });
    } catch (dbError) {
      console.error('Database query error:', dbError);
      return NextResponse.json(
        { success: false, error: { code: 'DATABASE_ERROR', message: 'Failed to find user' } },
        { status: 500 }
      );
    }
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
        { status: 401 }
      );
    }

    // Check password
    let isValidPassword;
    try {
      isValidPassword = await user.comparePassword(password);
    } catch (error) {
      console.error('Password comparison error:', error);
      return NextResponse.json(
        { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to verify password' } },
        { status: 500 }
      );
    }
    
    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } },
        { status: 401 }
      );
    }

    // Check if email is verified
    if (!user.emailVerified) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'EMAIL_NOT_VERIFIED', 
            message: 'Please verify your email address before logging in. Check your inbox for the verification link.' 
          } 
        },
        { status: 403 }
      );
    }

    // Generate token
    const token = generateToken(user);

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
        token,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_JSON', message: 'Invalid request format' } },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to login' } },
      { status: 500 }
    );
  }
}

