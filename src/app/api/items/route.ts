import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Item } from "@/lib/models/Item";
import { Category } from "@/lib/models/Category";
import { getCurrentUser, getCurrentUserId } from "@/lib/auth";
import { withCache, cache, SHORT_TTL } from "@/lib/cache";
import mongoose from "mongoose";

export async function GET(request: NextRequest) {
  try {
    // Start DB connection early (non-blocking if already connected)
    const dbPromise = dbConnect();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") || "20"))
    );
    const skip = (page - 1) * limit;

    const filters: Record<string, unknown> = {};
    const status = searchParams.get("status");
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");
    const myItems = searchParams.get("myItems") === "true";

    if (status) filters.status = status;
    if (categoryId) {
      // Convert to ObjectId for proper matching
      filters.categoryId = new mongoose.Types.ObjectId(categoryId);
    }
    // Use regex for text search (more flexible than $text which requires text index)
    // For better performance with large datasets, consider adding a text index
    if (search) {
      filters.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
      ];
    }

    // Handle "my items" filter - only fetch user if needed
    let userId: string | null = null;
    if (myItems) {
      // Use synchronous user ID extraction (fastest path)
      userId = getCurrentUserId(request);
      if (userId) {
        // Convert to ObjectId for proper matching
        filters.reporterId = new mongoose.Types.ObjectId(userId);
      }
    }

    // Ensure DB is connected before queries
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

    // Create cache key based on filters (more specific = better cache hit rate)
    const cacheKey = `items:list:${JSON.stringify(filters)}:p${page}:l${limit}`;

    try {
      // Use optimized caching with request deduplication
      const { items, total } = await withCache(
        cacheKey,
        async () => {
          // Build aggregation pipeline for much faster queries (replaces populate)
          const pipeline: mongoose.PipelineStage[] = [
            // Match stage
            { $match: filters },
            // Lookup reporter (replaces populate)
            {
              $lookup: {
                from: "users",
                localField: "reporterId",
                foreignField: "_id",
                as: "reporter",
                pipeline: [{ $project: { name: 1, email: 1 } }],
              },
            },
            // Lookup category (replaces populate)
            {
              $lookup: {
                from: "categories",
                localField: "categoryId",
                foreignField: "_id",
                as: "category",
                pipeline: [{ $project: { name: 1 } }],
              },
            },
            // Unwind arrays to objects
            {
              $addFields: {
                reporterId: { $arrayElemAt: ["$reporter", 0] },
                categoryId: { $arrayElemAt: ["$category", 0] },
              },
            },
            // Remove temporary arrays and security hash
            {
              $project: {
                reporter: 0,
                category: 0,
                securityAnswerHash: 0,
              },
            },
            // Sort
            { $sort: { submissionTime: -1 } },
            // Pagination
            { $skip: skip },
            { $limit: limit },
          ];

          // Execute aggregation and count in parallel
          const [fetchedItems, fetchedTotal] = await Promise.all([
            Item.aggregate(pipeline).exec(),
            // Use estimatedDocumentCount for unfiltered queries (much faster)
            Object.keys(filters).length === 0
              ? Item.estimatedDocumentCount()
              : Item.countDocuments(filters).exec(),
          ]);

          return { items: fetchedItems, total: fetchedTotal };
        },
        SHORT_TTL // 30 second cache for lists
      );

      return NextResponse.json({
        success: true,
        data: {
          items,
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        },
      });
    } catch (dbError) {
      console.error("Database query error:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: { code: "DATABASE_ERROR", message: "Failed to fetch items" },
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Get items error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to get items" },
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Start parsing body and getting user in parallel
    const [bodyResult, user] = await Promise.all([
      request.json().catch(() => null),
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

    const {
      title,
      description,
      categoryId,
      location,
      securityQuestion,
      securityAnswer,
      images,
    } = bodyResult;

    // Validate required fields
    if (!title || !description || !categoryId || !location) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Title, description, category, and location are required",
          },
        },
        { status: 400 }
      );
    }

    // Validate title length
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

    // Validate description length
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

    // Validate images (simplified)
    if (images && Array.isArray(images)) {
      if (images.length > 3) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Maximum 3 images allowed",
            },
          },
          { status: 400 }
        );
      }

      const maxBase64Size = 5 * 1024 * 1024 * 1.34;
      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        if (
          typeof image !== "string" ||
          (image.length * 3) / 4 > maxBase64Size
        ) {
          return NextResponse.json(
            {
              success: false,
              error: {
                code: "VALIDATION_ERROR",
                message:
                  typeof image !== "string"
                    ? `Image ${i + 1} is invalid`
                    : `Image ${i + 1} exceeds 5MB limit`,
              },
            },
            { status: 400 }
          );
        }
      }
    }

    // Database connection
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

    // Verify category exists using lean() for faster query
    const category = await Category.findById(categoryId).lean();
    if (!category) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "CATEGORY_NOT_FOUND", message: "Category not found" },
        },
        { status: 404 }
      );
    }

    // Create item object
    const itemData: Record<string, unknown> = {
      title: trimmedTitle,
      description: trimmedDescription,
      categoryId,
      reporterId: user._id,
      submissionTime: new Date(),
      location: location.trim(),
      originalImages: images || [],
      status: "found",
      securityQuestion: securityQuestion?.trim() || undefined,
    };

    // Hash security answer if provided (import bcrypt at top level for better performance)
    if (securityAnswer) {
      const bcrypt = await import("bcryptjs");
      const salt = await bcrypt.genSalt(8); // Use 8 rounds instead of 10 for faster hashing
      itemData.securityAnswerHash = await bcrypt.hash(
        securityAnswer.toLowerCase().trim(),
        salt
      );
    }

    const item = new Item(itemData);

    try {
      await item.save();
      // Invalidate only list caches (more targeted)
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

      if (error.code === 11000) {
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
          error: { code: "DATABASE_ERROR", message: "Failed to save item" },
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
        $addFields: {
          reporterId: { $arrayElemAt: ["$reporter", 0] },
          categoryId: { $arrayElemAt: ["$category", 0] },
        },
      },
      {
        $project: {
          reporter: 0,
          category: 0,
          securityAnswerHash: 0,
        },
      },
    ]).exec();

    const resultItem = populatedItem[0] || {
      ...item.toObject(),
      securityAnswerHash: undefined,
    };

    return NextResponse.json(
      {
        success: true,
        data: { item: resultItem },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create item error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to create item" },
      },
      { status: 500 }
    );
  }
}
