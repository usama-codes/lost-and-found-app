import { NextResponse, NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import Item from "@/models/Item";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await dbConnect();

    const item = await Item.findById(id)
      .select("-verificationAnswer") // Exclude sensitive field
      .populate("reportedBy", "name badge")
      .lean();

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    // Don't send verification answer to client
    const sanitizedItem = {
      ...item,
      verificationAnswer: undefined,
    };

    return NextResponse.json(sanitizedItem);
  } catch (error: any) {
    console.error("Error fetching item:", error);
    return NextResponse.json(
      { error: "Failed to fetch item" },
      { status: 500 }
    );
  }
}
