import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { Category } from "@/lib/models/Category";

export const dynamic = "force-dynamic";

/**
 * Called weekly by Vercel Cron (see vercel.json). MongoDB Atlas pauses free
 * clusters after a long stretch with no connections, which takes the site down.
 * Reads the database directly so a cached response can't hide a paused cluster.
 */
export async function GET() {
  try {
    await dbConnect();
    await Category.findOne().select("_id").lean().exec();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Keep-alive error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
