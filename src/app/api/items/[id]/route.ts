import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import {
  Item,
  STATUS_TRANSITIONS,
  TERMINAL_STATUSES,
  ItemStatus,
} from "@/lib/models/Item";
import { getCurrentUser, getCurrentUserId, getTokenPayload } from "@/lib/auth";
import { withCache, cache, SHORT_TTL } from "@/lib/cache";
import mongoose from "mongoose";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Start DB connection early
    const dbPromise = dbConnect();
    const { id } = await params;

    // Ensure DB is ready
    try {
      await dbPromise;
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

    try {
      // Cache individual items for 60 seconds
      const item = await withCache(
        `item:detail:${id}`,
        async () => {
          // Use aggregation pipeline for much faster query (replaces populate)
          const result = await Item.aggregate([
            { $match: { _id: new mongoose.Types.ObjectId(id) } },
            {
              $lookup: {
                from: "users",
                localField: "reporterId",
                foreignField: "_id",
                as: "reporter",
                pipeline: [{ $project: { name: 1, email: 1 } }],
              },
            },
            {
              $lookup: {
                from: "categories",
                localField: "categoryId",
                foreignField: "_id",
                as: "category",
                pipeline: [{ $project: { name: 1 } }],
              },
            },
            {
              $lookup: {
                from: "users",
                localField: "claimantId",
                foreignField: "_id",
                as: "claimant",
                pipeline: [{ $project: { _id: 1 } }],
              },
            },
            {
              $addFields: {
                reporterId: { $arrayElemAt: ["$reporter", 0] },
                categoryId: { $arrayElemAt: ["$category", 0] },
                claimantId: { $arrayElemAt: ["$claimant", 0] },
              },
            },
            {
              $project: {
                reporter: 0,
                category: 0,
                claimant: 0,
                securityAnswerHash: 0,
              },
            },
          ]).exec();

          return result[0] || null;
        },
        SHORT_TTL
      );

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
        data: { item },
      });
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
  } catch (error) {
    console.error("Get item error:", error);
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
    // Start parallel operations
    const [paramsResult, bodyResult, dbResult, user] = await Promise.all([
      params,
      request.json().catch(() => null),
      dbConnect(),
      getCurrentUser(request),
    ]);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        },
        { status: 401 }
      );
    }

    if (!bodyResult) {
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

    const { id } = paramsResult;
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

    const { title, description, securityQuestion, securityAnswer, status } =
      bodyResult;

    // Validate title and description if provided
    if (title !== undefined) {
      const trimmedTitle = title.trim();
      if (trimmedTitle.length === 0 || trimmedTitle.length > 200) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message:
                trimmedTitle.length === 0
                  ? "Title cannot be empty"
                  : "Title must be 200 characters or less",
            },
          },
          { status: 400 }
        );
      }
    }

    if (description !== undefined) {
      const trimmedDescription = description.trim();
      if (trimmedDescription.length === 0 || trimmedDescription.length > 2000) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message:
                trimmedDescription.length === 0
                  ? "Description cannot be empty"
                  : "Description must be 2000 characters or less",
            },
          },
          { status: 400 }
        );
      }
    }

    // Handle status update
    if (status) {
      if (status === "claimed" && isOwner && !isAdmin) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "FORBIDDEN",
              message: "You cannot mark your own item as claimed.",
            },
          },
          { status: 403 }
        );
      }

      if (status === "returned" && !isOwner && !isClaimant && !isAdmin) {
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
      const bcrypt = await import("bcryptjs");
      const salt = await bcrypt.genSalt(8);
      item.securityAnswerHash = await bcrypt.hash(
        securityAnswer.toLowerCase().trim(),
        salt
      );
    }

    try {
      await item.save();
      // Targeted cache invalidation
      cache.delete(`item:detail:${id}`);
      cache.invalidate("items:list:");
    } catch (dbError: unknown) {
      const error = dbError as {
        name?: string;
        code?: number;
        message?: string;
      };
      console.error("Item save error:", dbError);

      if (error.name === "ValidationError") {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: error.message || "Validation failed",
            },
          },
          { status: 400 }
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

    // Use aggregation to get populated item (faster than populate)
    const populatedItem = await Item.aggregate([
      { $match: { _id: item._id } },
      {
        $lookup: {
          from: "users",
          localField: "reporterId",
          foreignField: "_id",
          as: "reporter",
          pipeline: [{ $project: { name: 1, email: 1 } }],
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
          pipeline: [{ $project: { name: 1 } }],
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "claimantId",
          foreignField: "_id",
          as: "claimant",
          pipeline: [{ $project: { _id: 1 } }],
        },
      },
      {
        $addFields: {
          reporterId: { $arrayElemAt: ["$reporter", 0] },
          categoryId: { $arrayElemAt: ["$category", 0] },
          claimantId: { $arrayElemAt: ["$claimant", 0] },
        },
      },
      {
        $project: {
          reporter: 0,
          category: 0,
          claimant: 0,
          securityAnswerHash: 0,
        },
      },
    ]).exec();

    const resultItem = populatedItem[0] || {
      ...item.toObject(),
      securityAnswerHash: undefined,
    };

    return NextResponse.json({
      success: true,
      data: { item: resultItem },
    });
  } catch (error) {
    console.error("Update item error:", error);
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
    // Fast auth check using token
    const payload = getTokenPayload(request);
    if (!payload) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "UNAUTHORIZED", message: "Authentication required" },
        },
        { status: 401 }
      );
    }

    const [{ id }, _] = await Promise.all([params, dbConnect()]);

    const item = await Item.findById(id).select("reporterId").lean();
    if (!item) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "ITEM_NOT_FOUND", message: "Item not found" },
        },
        { status: 404 }
      );
    }

    // Check authorization using token payload (no DB lookup needed)
    const isOwner = item.reporterId.toString() === payload.userId;
    const isAdmin = payload.role === "admin";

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
      // Targeted cache invalidation
      cache.delete(`item:detail:${id}`);
      cache.invalidate("items:list:");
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
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to delete item" },
      },
      { status: 500 }
    );
  }
}
