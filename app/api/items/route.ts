import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import Item from '@/models/Item';
import User from '@/models/User';
import { authOptions } from '@/lib/auth';
import { calculateBadge } from '@/lib/utils';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const status = searchParams.get('status') || 'active';
    const limit = parseInt(searchParams.get('limit') || '100');
    const skip = parseInt(searchParams.get('skip') || '0');

    await dbConnect();

    const query: any = { status };

    if (type) {
      query.type = type;
    }

    if (category && category !== 'all') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Optimize query: select only needed fields, limit results, use indexes
    const items = await Item.find(query)
      .select('-verificationAnswer -claimAttempts') // Exclude large/sensitive fields
      .populate('reportedBy', 'name badge')
      .sort({ createdAt: -1 })
      .limit(Math.min(limit, 100)) // Cap at 100 items
      .skip(skip)
      .lean();

    // Return array directly for backward compatibility
    // Exclude verification answers
    const sanitizedItems = items.map(item => ({
      ...item,
      verificationAnswer: undefined,
    }));

    return NextResponse.json(sanitizedItems);
  } catch (error: any) {
    console.error('Error fetching items:', error);
    return NextResponse.json(
      { error: 'Failed to fetch items' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const {
      type,
      title,
      description,
      category,
      images,
      location,
      date,
      verificationQuestion,
      verificationAnswer,
    } = await request.json();

    // Validation
    if (!type || !title || !description || !category || !location || !date) {
      return NextResponse.json(
        { error: 'All required fields must be provided' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Hash verification answer if provided
    let hashedAnswer;
    if (verificationAnswer) {
      hashedAnswer = await bcrypt.hash(verificationAnswer.toLowerCase().trim(), 10);
    }

    // Create item
    const item = await Item.create({
      type,
      title,
      description,
      category,
      images: images || [],
      location,
      date: new Date(date),
      reportedBy: (session.user as any).id,
      verificationQuestion,
      verificationAnswer: hashedAnswer,
    });

    // Update user stats
    const user = await User.findById((session.user as any).id);
    if (user) {
      user.itemsReported += 1;
      
      // Add points based on item type
      if (type === 'found') {
        user.contributionPoints += 1;
      } else {
        user.contributionPoints += 0.5;
      }

      // Update badge
      user.badge = calculateBadge(user.contributionPoints);

      await user.save();
    }

    return NextResponse.json(
      { message: 'Item reported successfully', item },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error creating item:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create item' },
      { status: 500 }
    );
  }
}

