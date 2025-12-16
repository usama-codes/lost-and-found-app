import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Item, ItemStatus } from '@/lib/models/Item';
import { requireAdmin } from '@/lib/auth';
import mongoose from 'mongoose';

// GET /api/admin/items/[id] - Get specific item
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    await dbConnect();
    const item = await Item.findById(id)
      .populate('reporterId', 'name email')
      .populate('claimantId', 'name email')
      .populate('categoryId', 'name');

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json(item);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
    }
    return NextResponse.json({ error: 'Failed to fetch item' }, { status: 500 });
  }
}

// PATCH /api/admin/items/[id] - Update item (only mutable fields)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    const body = await request.json();
    
    // Only allow updating mutable fields (NOT: reporterId, submissionTime, location, originalImages)
    const allowedUpdates = ['title', 'description', 'categoryId', 'status', 'claimantId', 'securityQuestion'];
    const updates: any = {};
    
    for (const key of allowedUpdates) {
      if (body[key] !== undefined) {
        updates[key] = body[key];
      }
    }

    // Validate status if provided
    const validStatuses: ItemStatus[] = ['found', 'claimed', 'returned', 'discarded'];
    if (updates.status && !validStatuses.includes(updates.status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    // Validate categoryId if provided
    if (updates.categoryId && !mongoose.Types.ObjectId.isValid(updates.categoryId)) {
      return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
    }

    // Validate claimantId if provided
    if (updates.claimantId && !mongoose.Types.ObjectId.isValid(updates.claimantId)) {
      return NextResponse.json({ error: 'Invalid claimant ID' }, { status: 400 });
    }

    await dbConnect();
    const item = await Item.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    )
      .populate('reporterId', 'name email')
      .populate('claimantId', 'name email')
      .populate('categoryId', 'name');

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json(item);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
    }
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}

// DELETE /api/admin/items/[id] - Delete item
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }

    await dbConnect();
    const item = await Item.findByIdAndDelete(id);

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Item deleted successfully' });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('Unauthorized') || error.message.includes('Forbidden')) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
    }
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
