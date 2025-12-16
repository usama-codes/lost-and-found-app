import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Item } from "@/lib/models/Item";
import { requireAdmin } from "@/lib/auth";
import { parseQuery, matchesQuery } from "@/lib/admin-query-language";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const queryString = searchParams.get("q") || "";

    const filters: Record<string, unknown> = {};
    if (status) {
      filters.status = status;
    }

    const items = await Item.find(filters)
      .populate("reporterId", "name email")
      .populate("categoryId", "name")
      .sort({ submissionTime: -1 })
      .lean();

    const sanitized = items.map((item) => ({
      ...item,
      securityAnswerHash: undefined,
    }));

    // Apply query language filter in memory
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

    const filtered = sanitized.filter((item) => matchesQuery(item, ast));

    return NextResponse.json({
      success: true,
      data: { items: filtered },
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
