import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { getCurrentUser, invalidateUserCache } from "@/lib/auth";
import { validateAndNormalizeMobileNumber } from "@/lib/auth";
import { User } from "@/lib/models/User";
import { withCache, cache } from "@/lib/cache";

export async function GET(request: NextRequest) {
  try {
    let user;
    try {
      user = await getCurrentUser(request);
    } catch (authError) {
      console.error("Authentication error:", authError);
      return NextResponse.json(
        {
          success: false,
          error: { code: "AUTH_ERROR", message: "Authentication failed" },
        },
        { status: 401 }
      );
    }

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "UNAUTHORIZED", message: "Not authenticated" },
        },
        { status: 401 }
      );
    }

    // Cache user data for 20 seconds
    const userData = await withCache(
      `user:${user._id}`,
      async () => ({
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        whatsappNumber: user.whatsappNumber,
        whatsappNumberVerified: user.whatsappNumberVerified,
        emailVerified: user.emailVerified,
      }),
      20000
    );

    return NextResponse.json({
      success: true,
      data: { user: userData },
    });
  } catch (error) {
    console.error("Get user error:", error);

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "INVALID_JSON", message: "Invalid request format" },
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to get user" },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "UNAUTHORIZED", message: "Not authenticated" },
        },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_JSON",
            message: "Invalid JSON in request body",
          },
        },
        { status: 400 }
      );
    }

    const { name, whatsappNumber } = body;

    if (name !== undefined) user.name = name;

    if (whatsappNumber !== undefined) {
      // Validate and normalize phone number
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

      // Check if phone number is already in use by another user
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

      let existingPhone;
      try {
        existingPhone = await User.findOne({
          whatsappNumber: normalizedPhone,
          _id: { $ne: user._id },
        });
      } catch (dbError) {
        console.error("Database query error:", dbError);
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "DATABASE_ERROR",
              message: "Failed to check phone number",
            },
          },
          { status: 500 }
        );
      }

      if (existingPhone) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "DUPLICATE_PHONE",
              message:
                "This phone number is already registered to another account",
            },
          },
          { status: 409 }
        );
      }

      // If phone number changed, keep it and consider verified (no phone verification system)
      if (user.whatsappNumber !== normalizedPhone) {
        user.whatsappNumber = normalizedPhone;
        user.whatsappNumberVerified = true;
      }
    }

    try {
      await user.save();
      // Invalidate both caches after profile update
      cache.invalidate(`user:${user._id}`);
      invalidateUserCache(user._id.toString());
    } catch (dbError: any) {
      console.error("User save error:", dbError);

      if (dbError.name === "ValidationError") {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: dbError.message || "Validation failed",
            },
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message: "Failed to update profile",
          },
        },
        { status: 500 }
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
    console.error("Update user error:", error);

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "INVALID_JSON", message: "Invalid request format" },
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to update profile" },
      },
      { status: 500 }
    );
  }
}
