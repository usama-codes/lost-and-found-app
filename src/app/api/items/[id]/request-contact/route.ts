import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Item } from "@/lib/models/Item";
import { User } from "@/lib/models/User";
import { getCurrentUser } from "@/lib/auth";
import { cache } from "@/lib/cache";

/**
 * Route for requesting contact information for items without security questions.
 * This allows anyone to request contact info, and the item is automatically marked as claimed.
 */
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

    // Prevent owner from requesting contact for their own item
    if (item.reporterId.toString() === user._id.toString()) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "You cannot request contact for your own item",
          },
        },
        { status: 403 }
      );
    }

    // Only allow for items without security questions
    if (item.securityQuestion || item.securityAnswerHash) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message:
              "This item has a security question. Please use the verify-answer endpoint instead.",
          },
        },
        { status: 400 }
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

    // Update item status to claimed (for items without security questions, first request marks as claimed)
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
        message:
          "Contact information provided. Please contact the finder to arrange pickup.",
        whatsappNumber: reporter.whatsappNumber,
        reporterName: reporter.name,
      },
    });
  } catch (error) {
    console.error("Request contact error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to request contact" },
      },
      { status: 500 }
    );
  }
}
