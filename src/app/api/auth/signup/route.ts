import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/models/User";
import { PendingSignup } from "@/lib/models/PendingSignup";
import {
  isValidEmail,
  isAllowedDomain,
  validateAndNormalizeMobileNumber,
} from "@/lib/auth";
import { generateVerificationToken, sendVerificationEmail } from "@/lib/email";
import { validateEmailExists } from "@/lib/email-validation";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    // Check for required environment variables early
    if (!process.env.MONGODB_URI) {
      console.error("MONGODB_URI environment variable is not set");
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFIG_ERROR",
            message: "Server configuration error. Please contact support.",
          },
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { email, password, name, whatsappNumber } = body;

    // Never allow clients to set role during signup
    if (body.role && body.role !== "user") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_ROLE",
            message: "Role cannot be set during signup",
          },
        },
        { status: 400 }
      );
    }

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Email and password are required",
          },
        },
        { status: 400 }
      );
    }

    // WhatsApp number is required for signup
    if (!whatsappNumber || !whatsappNumber.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "WhatsApp number is required",
          },
        },
        { status: 400 }
      );
    }

    // Validate and normalize mobile number
    const phoneValidation = validateAndNormalizeMobileNumber(whatsappNumber);
    if (!phoneValidation.valid || !phoneValidation.normalized) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_PHONE",
            message: phoneValidation.error || "Invalid phone number format",
          },
        },
        { status: 400 }
      );
    }

    const normalizedPhone = phoneValidation.normalized;

    // Check if phone number is already in use
    try {
      await dbConnect();
    } catch (dbError) {
      console.error("Database connection error:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message: "Database connection failed. Please try again later.",
          },
        },
        { status: 500 }
      );
    }
    const existingPhone = await User.findOne({
      whatsappNumber: normalizedPhone,
    });
    if (existingPhone) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DUPLICATE_PHONE",
            message: "This phone number is already registered",
          },
        },
        { status: 409 }
      );
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_EMAIL_FORMAT",
            message: "Invalid email format",
          },
        },
        { status: 400 }
      );
    }

    if (!isAllowedDomain(email)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_EMAIL_DOMAIN",
            message: "Only @student.nust.edu.pk emails are allowed",
          },
        },
        { status: 400 }
      );
    }

    const emailValidation = await validateEmailExists(email);
    if (!emailValidation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNDELIVERABLE_EMAIL",
            message:
              emailValidation.error ||
              "This email address could not be verified. Please use your official Outlook address.",
          },
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Password must be at least 6 characters",
          },
        },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DUPLICATE_ERROR",
            message: "An account with this email already exists",
          },
        },
        { status: 409 }
      );
    }

    // Check if there's already a pending signup for this email
    const existingPending = await PendingSignup.findOne({
      email: email.toLowerCase(),
    });
    if (existingPending) {
      // Delete old pending signup if exists
      await PendingSignup.deleteOne({ email: email.toLowerCase() });
    }

    // Generate email verification token
    const verificationToken = generateVerificationToken();
    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + 24); // 24 hours expiry

    // Hash password before storing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Store pending signup (account not created yet)
    const pendingSignup = await PendingSignup.create({
      email: email.toLowerCase(),
      password: hashedPassword,
      name: name || undefined,
      whatsappNumber: normalizedPhone,
      verificationToken,
      tokenExpiry,
    });

    // Send verification email
    try {
      await sendVerificationEmail(
        pendingSignup.email,
        pendingSignup.name,
        verificationToken
      );
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      // Delete pending signup if email fails
      await PendingSignup.deleteOne({ _id: pendingSignup._id });
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "EMAIL_SEND_FAILED",
            message: "Failed to send verification email. Please try again.",
          },
        },
        { status: 500 }
      );
    }

    // Account will be created only after email verification
    return NextResponse.json({
      success: true,
      data: {
        message:
          "Please check your email to verify your account and complete registration.",
        email: pendingSignup.email,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("MONGODB_URI")) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "CONFIG_ERROR",
              message: "Server configuration error. Please contact support.",
            },
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Failed to create account. Please try again.",
        },
      },
      { status: 500 }
    );
  }
}
