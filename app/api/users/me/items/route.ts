import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import dbConnect from '@/lib/mongodb';
import Item from '@/models/Item';
import { authOptions } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    await dbConnect();

    const items = await Item.find({ reportedBy: (session.user as any).id })
      .select('-verificationAnswer -claimAttempts') // Exclude large/sensitive fields
      .populate('reportedBy', 'name badge')
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100))
      .lean();

    return NextResponse.json(items);
  } catch (error: any) {
    console.error('Error fetching user items:', error);
    return NextResponse.json(
      { error: 'Failed to fetch items' },
      { status: 500 }
    );
  }
}

