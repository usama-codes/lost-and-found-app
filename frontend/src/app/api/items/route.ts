import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Item } from '@/lib/models/Item';
import { Category } from '@/lib/models/Category';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const filters: Record<string, unknown> = {};

    if (searchParams.get('status')) {
      filters.status = searchParams.get('status');
    }

    if (searchParams.get('categoryId')) {
      filters.categoryId = searchParams.get('categoryId');
    }

    if (searchParams.get('search')) {
      filters.$text = { $search: searchParams.get('search') };
    }

    // My items filter
    if (searchParams.get('myItems') === 'true') {
      const user = await getCurrentUser(request);
      if (user) {
        filters.reporterId = user._id;
      }
    }

    const [items, total] = await Promise.all([
      Item.find(filters)
        .populate('reporterId', 'name email')
        .populate('categoryId', 'name')
        .sort({ submissionTime: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Item.countDocuments(filters),
    ]);

    // Remove sensitive fields
    const sanitizedItems = items.map(item => ({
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
    console.error('Get items error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get items' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }

    await dbConnect();

    const body = await request.json();
    const { title, description, categoryId, location, securityQuestion, securityAnswer, images } = body;

    // Validate required fields
    if (!title || !description || !categoryId || !location) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Title, description, category, and location are required' } },
        { status: 400 }
      );
    }

    // Verify category exists
    const category = await Category.findById(categoryId);
    if (!category) {
      return NextResponse.json(
        { success: false, error: { code: 'CATEGORY_NOT_FOUND', message: 'Category not found' } },
        { status: 404 }
      );
    }

    // Create item
    const item = new Item({
      title,
      description,
      categoryId,
      reporterId: user._id,
      submissionTime: new Date(),
      location,
      originalImages: images || [],
      status: 'found',
      securityQuestion,
    });

    // Set security answer if provided
    if (securityAnswer) {
      const bcrypt = require('bcryptjs');
      const salt = await bcrypt.genSalt(10);
      item.securityAnswerHash = await bcrypt.hash(securityAnswer.toLowerCase().trim(), salt);
    }

    await item.save();

    await item.populate('reporterId', 'name email');
    await item.populate('categoryId', 'name');

    return NextResponse.json({
      success: true,
      data: {
        item: {
          ...item.toObject(),
          securityAnswerHash: undefined,
        },
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Create item error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to create item' } },
      { status: 500 }
    );
  }
}

