import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Item } from "@/lib/models/Item";
import { Category } from "@/lib/models/Category";
import { getCurrentUser } from "@/lib/auth";
import { withCache, cache } from "@/lib/cache";

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const filters: Record<string, unknown> = {};

    if (searchParams.get("status")) {
      filters.status = searchParams.get("status");
    }

    if (searchParams.get("categoryId")) {
      filters.categoryId = searchParams.get("categoryId");
    }

    if (searchParams.get("search")) {
      filters.$text = { $search: searchParams.get("search") };
    }

    // My items filter
    let userId = null;
    if (searchParams.get("myItems") === "true") {
      const user = await getCurrentUser(request);
      if (user) {
        filters.reporterId = user._id;
        userId = user._id.toString();
      }
    }

    // Create cache key based on filters
    const cacheKey = `items:${JSON.stringify(filters)}:${page}:${limit}`;

    let items, total;
    try {
      // Use cache for GET requests
      const cachedResult = await withCache(
        cacheKey,
        async () => {
          const [fetchedItems, fetchedTotal] = await Promise.all([
            Item.find(filters)
              .populate("reporterId", "name email")
              .populate("categoryId", "name")
              .sort({ submissionTime: -1 })
              .skip(skip)
              .limit(limit)
              .lean(),
            Item.countDocuments(filters),
          ]);
          return { items: fetchedItems, total: fetchedTotal };
        },
        30000
      ); // Cache for 30 seconds

      items = cachedResult.items;
      total = cachedResult.total;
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

    // Remove sensitive fields
    const sanitizedItems = items.map((item) => ({
      ...item,
      securityAnswerHash: undefined,
    }));

    return NextResponse.json({
      success: true,
      data: {
        items: sanitizedItems,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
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

    // Parse JSON body with error handling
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

    const {
      title,
      description,
      categoryId,
      location,
      securityQuestion,
      securityAnswer,
      images,
    } = body;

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
    if (trimmedTitle.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Title cannot be empty" },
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

    // Validate description length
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

    // Validate images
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

      // Validate each image (base64 string size)
      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        if (typeof image !== "string") {
          return NextResponse.json(
            {
              success: false,
              error: {
                code: "VALIDATION_ERROR",
                message: `Image ${i + 1} is invalid`,
              },
            },
            { status: 400 }
          );
        }

        // Base64 image size estimation: base64 is ~33% larger than binary
        // For 5MB binary, base64 would be ~6.67MB
        const base64Size = (image.length * 3) / 4;
        const maxBase64Size = 5 * 1024 * 1024 * 1.34; // ~6.7MB for 5MB binary
        if (base64Size > maxBase64Size) {
          return NextResponse.json(
            {
              success: false,
              error: {
                code: "VALIDATION_ERROR",
                message: `Image ${i + 1} exceeds 5MB limit`,
              },
            },
            { status: 400 }
          );
        }
      }
    }

    // Database connection with error handling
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

    // Verify category exists
    let category;
    try {
      category = await Category.findById(categoryId);
    } catch (dbError) {
      console.error("Category lookup error:", dbError);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DATABASE_ERROR",
            message: "Failed to verify category",
          },
        },
        { status: 500 }
      );
    }

    if (!category) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "CATEGORY_NOT_FOUND", message: "Category not found" },
        },
        { status: 404 }
      );
    }

    // Create item
    const item = new Item({
      title: trimmedTitle,
      description: trimmedDescription,
      categoryId,
      reporterId: user._id,
      submissionTime: new Date(),
      location: location.trim(),
      originalImages: images || [],
      status: "found",
      securityQuestion: securityQuestion?.trim() || undefined,
    });

    // Set security answer if provided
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
      // Invalidate items cache after creating new item
      cache.invalidate("items:");
    } catch (dbError: any) {
      console.error("Item save error:", dbError);

      // Handle MongoDB validation errors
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

      // Handle duplicate key errors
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
          error: { code: "DATABASE_ERROR", message: "Failed to save item" },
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

    return NextResponse.json(
      {
        success: true,
        data: {
          item: {
            ...item.toObject(),
            securityAnswerHash: undefined,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create item error:", error);

    // Handle specific error types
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
        error: { code: "INTERNAL_ERROR", message: "Failed to create item" },
      },
      { status: 500 }
    );
  }
}
