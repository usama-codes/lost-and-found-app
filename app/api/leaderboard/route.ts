import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function GET() {
  try {
    await dbConnect();

    // Optimize: Use index on contributionPoints, limit fields, use lean
    const users = await User.find()
      .select('name contributionPoints badge itemsReported successfulMatches')
      .sort({ contributionPoints: -1, successfulMatches: -1 })
      .limit(50)
      .lean();

    return NextResponse.json(users);
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leaderboard' },
      { status: 500 }
    );
  }
}

