import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Item } from "@/lib/models/Item";
import { requireAdmin } from "@/lib/auth";
import { parseQuery, matchesQuery } from "@/lib/admin-query-language";
import mongoose from "mongoose";

/**
 * Convert query AST to MongoDB filter (supports simple conditions only)
 * Complex queries with OR/AND will fall back to in-memory filtering on paginated results
 */
function astToMongoFilter(ast: ReturnType<typeof parseQuery>): Record<string, unknown> | null {
  if (!ast) return null;
  
  if (ast.type === "Condition") {
    const filter: Record<string, unknown> = {};
    switch (ast.field) {
      case "status":
        if (ast.op === ":") {
          filter.status = ast.value;
        } else {
          filter.status = { $regex: ast.value, $options: "i" };
        }
        return filter;
      case "title":
        if (ast.op === ":") {
          filter.title = ast.value;
        } else {
          filter.title = { $regex: ast.value, $options: "i" };
        }
        return filter;
      case "location":
        if (ast.op === ":") {
          filter.location = ast.value;
        } else {
          filter.location = { $regex: ast.value, $options: "i" };
        }
        return filter;
      case "reporter":
        // Reporter filtering needs to be done after lookup
        return null;
    }
  }
  
  // Complex queries (AND/OR) - return null to use in-memory filtering
  return null;
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const queryString = searchParams.get("q") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50")));
    const skip = (page - 1) * limit;

    // Parse query language
    let ast = null;
    if (queryString.trim().length > 0) {
      try {
        ast = parseQuery(queryString);
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "Invalid query syntax";
        return NextResponse.json(
          {
            success: false,
            error: {
              code: "INVALID_QUERY",
              message,
            },
          },
          { status: 400 }
        );
      }
    }

    // Build MongoDB filter
    const filters: Record<string, unknown> = {};
    if (status) {
      filters.status = status;
    }

    // Try to convert AST to MongoDB filter (for simple queries)
    const mongoFilter = astToMongoFilter(ast);
    if (mongoFilter) {
      Object.assign(filters, mongoFilter);
    }

    // Build aggregation pipeline with $lookup (much faster than populate)
    const pipeline: mongoose.PipelineStage[] = [
      { $match: filters },
      // Lookup reporter
      {
        $lookup: {
          from: "users",
          localField: "reporterId",
          foreignField: "_id",
          as: "reporter",
          pipeline: [{ $project: { name: 1, email: 1 } }],
        },
      },
      // Lookup category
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
    ];

    // For complex queries, we need to filter after lookup but before pagination
    // This is still better than loading everything
    const needsInMemoryFilter = ast && !mongoFilter;

    if (needsInMemoryFilter) {
      // Get more items to filter, then paginate
      const allItems = await Item.aggregate(pipeline).exec();
      const filtered = allItems.filter((item) => matchesQuery(item, ast));
      const paginated = filtered.slice(skip, skip + limit);
      const total = filtered.length;

      return NextResponse.json({
        success: true,
        data: {
          items: paginated,
          pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        },
      });
    }

    // Simple query - use database pagination (much faster)
    const [items, total] = await Promise.all([
      Item.aggregate([...pipeline, { $skip: skip }, { $limit: limit }]).exec(),
      Object.keys(filters).length === 0
        ? Item.estimatedDocumentCount()
        : Item.countDocuments(filters).exec(),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message.includes("Unauthorized") ||
        error.message.includes("Forbidden")
      ) {
        return NextResponse.json(
          {
            success: false,
            error: { code: "FORBIDDEN", message: error.message },
          },
          { status: 403 }
        );
      }
    }
    console.error("Admin list items error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to list items" },
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin(request);

    await dbConnect();

    const body = await request.json();
    const { itemId } = body as { itemId?: string };

    if (!itemId) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "VALIDATION_ERROR", message: "itemId is required" },
        },
        { status: 400 }
      );
    }

    const deleted = await Item.findByIdAndDelete(itemId);
    if (!deleted) {
      return NextResponse.json(
        {
          success: false,
          error: { code: "NOT_FOUND", message: "Item not found" },
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { message: "Item deleted" },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message.includes("Unauthorized") ||
        error.message.includes("Forbidden")
      ) {
        return NextResponse.json(
          {
            success: false,
            error: { code: "FORBIDDEN", message: error.message },
          },
          { status: 403 }
        );
      }
    }
    console.error("Admin delete item error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to delete item" },
      },
      { status: 500 }
    );
  }
}
