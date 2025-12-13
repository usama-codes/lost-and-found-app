import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/mongodb";
import Item from "@/models/Item";
import User from "@/models/User";
import { authOptions } from "@/lib/auth";
import { calculateBadge } from "@/lib/utils";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { answer } = await request.json();
    const { id } = await params;

    await dbConnect();

    const item = await Item.findById(id).populate("reportedBy") as any;

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    if (item.type !== "found") {
      return NextResponse.json(
        { error: "Only found items can be claimed" },
        { status: 400 }
      );
    }

    if (item.status !== "active") {
      return NextResponse.json(
        { error: "This item is no longer available" },
        { status: 400 }
      );
    }

    if (item.reportedBy._id.toString() === (session.user as any).id) {
      return NextResponse.json(
        { error: "You cannot claim your own item" },
        { status: 400 }
      );
    }

    // Check for existing claim attempt from this user
    const existingClaim = item.claimAttempts.find(
      (attempt: any) => attempt.userId.toString() === (session.user as any).id
    );

    if (existingClaim && existingClaim.approved) {
      return NextResponse.json(
        { error: "You have already successfully claimed this item" },
        { status: 400 }
      );
    }

    // Verify answer if verification question exists
    if (item.verificationQuestion && item.verificationAnswer) {
      if (!answer) {
        return NextResponse.json(
          { error: "Answer is required for this item" },
          { status: 400 }
        );
      }

      const isAnswerCorrect = await bcrypt.compare(
        answer.toLowerCase().trim(),
        item.verificationAnswer
      );

      // Record claim attempt
      item.claimAttempts.push({
        userId: (session.user as any).id,
        answer: answer,
        timestamp: new Date(),
        approved: isAnswerCorrect,
      });

      if (!isAnswerCorrect) {
        await item.save();

        // Apply penalty to claimer
        const claimer = await User.findById((session.user as any).id);
        if (claimer) {
          claimer.contributionPoints = Math.max(
            0,
            claimer.contributionPoints - 0.5
          );
          claimer.badge = calculateBadge(claimer.contributionPoints);
          await claimer.save();
        }

        return NextResponse.json(
          { error: "Incorrect answer. Please try again." },
          { status: 400 }
        );
      }
    } else {
      // No verification required - auto-approve
      item.claimAttempts.push({
        userId: (session.user as any).id,
        answer: answer || "No verification required",
        timestamp: new Date(),
        approved: true,
      });
    }

    // Update item status to claimed
    item.status = "claimed";
    await item.save();

    // Update reporter stats - add bonus for successful match
    const reporter = await User.findById(item.reportedBy._id);
    if (reporter) {
      reporter.successfulMatches += 1;
      reporter.contributionPoints += 3; // Bonus points for successful match
      reporter.badge = calculateBadge(reporter.contributionPoints);
      await reporter.save();
    }

    // Return reporter's WhatsApp number
    return NextResponse.json({
      success: true,
      message: "Item claimed successfully!",
      reporterName: (item.reportedBy as any).name,
      whatsappNumber: (item.reportedBy as any).whatsappNumber,
    });
  } catch (error: any) {
    console.error("Error claiming item:", error);
    return NextResponse.json(
      { error: error.message || "Failed to claim item" },
      { status: 500 }
    );
  }
}
