import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Item } from "@/lib/models/Item";
import { User } from "@/lib/models/User";
import { getCurrentUser } from "@/lib/auth";
import { cache } from "@/lib/cache";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        },
        { status: 401 }
      );
    }

    await dbConnect();
    const { id } = await params;

    const item = await Item.findById(id);
    if (!item) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "ITEM_NOT_FOUND", message: "Item not found" },
        },
        { status: 404 }
      );
    }

    // Prevent owner from claiming their own item
    if (item.reporterId.toString() === user._id.toString()) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "You cannot claim your own item",
          },
        },
        { status: 403 }
      );
    }

    // This endpoint is only for items with security questions
    if (!item.securityQuestion || !item.securityAnswerHash) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message:
              "This item does not have a security question. Use the request-contact endpoint instead.",
          },
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { answer } = body;

    if (!answer) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Answer is required" },
        },
        { status: 400 }
      );
    }

    // Verify answer
    const isCorrect = await item.verifySecurityAnswer(answer);

    if (!isCorrect) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Incorrect answer. Please try again.",
          },
        },
        { status: 401 }
      );
    }

    // Get reporter's WhatsApp number
    const reporter = await User.findById(item.reporterId);

    if (!reporter || !reporter.whatsappNumber) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: "Reporter has not set a WhatsApp number",
          },
        },
        { status: 404 }
      );
    }

    // Update item status to claimed
    if (item.status === "found") {
      item.status = "claimed";
      item.claimantId = user._id;
      await item.save();
      // Invalidate cache after status update
      cache.invalidate(`item:${id}`);
      cache.invalidate("items:");
    }

    return NextResponse.json({
      success: true,
      data: {
        message: "Correct answer! Here is the contact information.",
        whatsappNumber: reporter.whatsappNumber,
        reporterName: reporter.name,
      },
    });
  } catch (error) {
    console.error("Verify answer error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to verify answer" },
      },
      { status: 500 }
    );
  }
}
