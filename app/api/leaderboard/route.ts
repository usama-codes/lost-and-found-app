import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';

export async function GET() {
  try {
    await dbConnect();

    const users = await User.find()
      .select('-password -email -whatsappNumber')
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

