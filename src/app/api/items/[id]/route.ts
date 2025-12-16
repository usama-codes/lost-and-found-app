import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import {
  Item,
  STATUS_TRANSITIONS,
  TERMINAL_STATUSES,
  ItemStatus,
} from "@/lib/models/Item";
import { getCurrentUser } from "@/lib/auth";
import { withCache, cache } from "@/lib/cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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

    const { id } = await params;

    let item;
    try {
      // Cache individual items for 30 seconds
      item = await withCache(
        `item:${id}`,
        async () => {
          return await Item.findById(id)
            .populate("reporterId", "name email")
            .populate("categoryId", "name")
            .populate("claimantId", "_id")
            .lean();
        },
        30000
      );
    } catch (dbError) {
      console.error("Database query error:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: { code: "DATABASE_ERROR", message: "Failed to fetch item" },
        },
        { status: 500 }
      );
    }

    if (!item) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "ITEM_NOT_FOUND", message: "Item not found" },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        item: {
          ...item,
          securityAnswerHash: undefined,
        },
      },
    });
  } catch (error) {
    console.error("Get item error:", error);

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
        error: { code: "INTERNAL_ERROR", message: "Failed to get item" },
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    // Check authorization
    const isOwner = item.reporterId.toString() === user._id.toString();
    const isClaimant =
      item.claimantId && item.claimantId.toString() === user._id.toString();
    const isAdmin = user.role === "admin";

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

    const { title, description, securityQuestion, securityAnswer, status } =
      body;

    // Validate title and description if provided
    if (title !== undefined) {
      const trimmedTitle = title.trim();
      if (trimmedTitle.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Title cannot be empty",
            },
          },
          { status: 400 }
        );
      }
      if (trimmedTitle.length > 200) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Title must be 200 characters or less",
            },
          },
          { status: 400 }
        );
      }
    }

    if (description !== undefined) {
      const trimmedDescription = description.trim();
      if (trimmedDescription.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Description cannot be empty",
            },
          },
          { status: 400 }
        );
      }
      if (trimmedDescription.length > 2000) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Description must be 2000 characters or less",
            },
          },
          { status: 400 }
        );
      }
    }

    // Handle status update
    if (status) {
      // Prevent reporter from marking their own item as claimed
      // Only someone who correctly answers the verification question can mark it as claimed
      if (status === "claimed" && isOwner && !isAdmin) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "FORBIDDEN",
              message:
                "You cannot mark your own item as claimed. Items are automatically marked as claimed when someone correctly answers the verification question.",
            },
          },
          { status: 403 }
        );
      }

      // Allow claimant to mark item as returned
      if (status === "returned") {
        if (!isOwner && !isClaimant && !isAdmin) {
          return NextResponse.json(
            {
              success: false,
              error: {
                code: "FORBIDDEN",
                message:
                  "Only the item reporter or claimant can mark this item as returned",
              },
            },
            { status: 403 }
          );
        }
      }

      // For other status updates, require owner or admin
      if (status !== "returned" && !isOwner && !isAdmin) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "FORBIDDEN",
              message: "Not authorized to modify this item",
            },
          },
          { status: 403 }
        );
      }

      // Check terminal status
      if (TERMINAL_STATUSES.includes(item.status as ItemStatus)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "TERMINAL_STATUS",
              message: `Cannot change status. Item is in terminal state: ${item.status}`,
            },
          },
          { status: 400 }
        );
      }

      // Check valid transition
      const allowedTransitions = STATUS_TRANSITIONS[item.status as ItemStatus];
      if (!allowedTransitions.includes(status as ItemStatus)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "INVALID_STATUS_TRANSITION",
              message: `Invalid transition from '${item.status}' to '${status}'`,
            },
          },
          { status: 400 }
        );
      }

      item.status = status;
    }

    // Update mutable fields
    if (title !== undefined) item.title = title.trim();
    if (description !== undefined) item.description = description.trim();
    if (securityQuestion !== undefined)
      item.securityQuestion = securityQuestion?.trim() || undefined;

    if (securityAnswer) {
      try {
        const bcrypt = require("bcryptjs");
        const salt = await bcrypt.genSalt(10);
        item.securityAnswerHash = await bcrypt.hash(
          securityAnswer.toLowerCase().trim(),
          salt
        );
      } catch (hashError) {
        console.error("Password hashing error:", hashError);
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "INTERNAL_ERROR",
              message: "Failed to process security answer",
            },
          },
          { status: 500 }
        );
      }
    }

    try {
      await item.save();
      // Invalidate cache for this specific item and all items lists
      cache.invalidate(`item:${id}`);
      cache.invalidate("items:");
    } catch (dbError: any) {
      console.error("Item save error:", dbError);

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

      if (dbError.code === 11000) {
        return NextResponse.json(
          {
            success: false,
            error: { code: "DUPLICATE_ERROR", message: "Item already exists" },
          },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: { code: "DATABASE_ERROR", message: "Failed to update item" },
        },
        { status: 500 }
      );
    }

    try {
      await item.populate("reporterId", "name email");
      await item.populate("categoryId", "name");
    } catch (populateError) {
      console.error("Populate error:", populateError);
      // Continue even if populate fails
    }

    return NextResponse.json({
      success: true,
      data: {
        item: {
          ...item.toObject(),
          securityAnswerHash: undefined,
        },
      },
    });
  } catch (error) {
    console.error("Update item error:", error);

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
        error: { code: "INTERNAL_ERROR", message: "Failed to update item" },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    // Check authorization
    const isOwner = item.reporterId.toString() === user._id.toString();
    const isAdmin = user.role === "admin";

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "Not authorized to delete this item",
          },
        },
        { status: 403 }
      );
    }

    try {
      await Item.findByIdAndDelete(id);
      // Invalidate cache for this item and all items lists
      cache.invalidate(`item:${id}`);
      cache.invalidate("items:");
    } catch (dbError) {
      console.error("Database delete error:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: { code: "DATABASE_ERROR", message: "Failed to delete item" },
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { message: "Item deleted successfully" },
    });
  } catch (error) {
    console.error("Delete item error:", error);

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
        error: { code: "INTERNAL_ERROR", message: "Failed to delete item" },
      },
      { status: 500 }
    );
  }
}
