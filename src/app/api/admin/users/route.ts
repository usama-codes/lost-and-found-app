import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { User } from "@/lib/models/User";
import { getCurrentUser } from "@/lib/auth";
import bcrypt from "bcryptjs";

function requireAdmin(user: any) {
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      {
        success: false,
        error: { code: "FORBIDDEN", message: "Admin access required" },
      },
      { status: 403 }
    );
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const adminError = requireAdmin(user);
    if (adminError) return adminError;

    await dbConnect();

    const users = await User.find({}, "email name role whatsappNumber createdAt").lean();

    return NextResponse.json({
      success: true,
      data: { users },
    });
  } catch (error) {
    console.error("Admin list users error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to list users" },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const adminError = requireAdmin(user);
    if (adminError) return adminError;

    await dbConnect();

    const body = await request.json();
    const { userId, role, newPassword } = body as {
      userId?: string;
      role?: "user" | "admin";
      newPassword?: string;
    };

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "userId is required" },
        },
        { status: 400 }
      );
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "User not found" },
        },
        { status: 404 }
      );
    }

    if (role) {
      targetUser.role = role;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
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
      const salt = await bcrypt.genSalt(10);
      targetUser.password = await bcrypt.hash(newPassword, salt);
    }

    await targetUser.save();

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: targetUser._id,
          email: targetUser.email,
          name: targetUser.name,
          role: targetUser.role,
        },
      },
    });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to update user" },
      },
      { status: 500 }
    );
  }
}


