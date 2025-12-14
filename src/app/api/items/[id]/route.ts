import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Item, STATUS_TRANSITIONS, TERMINAL_STATUSES, ItemStatus } from '@/lib/models/Item';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;

    const item = await Item.findById(id)
      .populate('reporterId', 'name email')
      .populate('categoryId', 'name')
      .populate('claimantId', '_id')
      .lean();

    if (!item) {
      return NextResponse.json(
        { success: false, error: { code: 'ITEM_NOT_FOUND', message: 'Item not found' } },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        item: {
          ...item,
          securityAnswerHash: undefined,
        },
      },
    });
  } catch (error) {
    console.error('Get item error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get item' } },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }

    await dbConnect();
    const { id } = await params;

    const item = await Item.findById(id);
    if (!item) {
      return NextResponse.json(
        { success: false, error: { code: 'ITEM_NOT_FOUND', message: 'Item not found' } },
        { status: 404 }
      );
    }

    // Check authorization
    const isOwner = item.reporterId.toString() === user._id.toString();
    const isClaimant = item.claimantId && item.claimantId.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';
    
    const body = await request.json();
    const { title, description, securityQuestion, securityAnswer, status } = body;

    // Handle status update
    if (status) {
      // Prevent reporter from marking their own item as claimed
      // Only someone who correctly answers the verification question can mark it as claimed
      if (status === 'claimed' && isOwner && !isAdmin) {
        return NextResponse.json(
          { success: false, error: { code: 'FORBIDDEN', message: 'You cannot mark your own item as claimed. Items are automatically marked as claimed when someone correctly answers the verification question.' } },
          { status: 403 }
        );
      }

      // Allow claimant to mark item as returned
      if (status === 'returned') {
        if (!isOwner && !isClaimant && !isAdmin) {
          return NextResponse.json(
            { success: false, error: { code: 'FORBIDDEN', message: 'Only the item reporter or claimant can mark this item as returned' } },
            { status: 403 }
          );
        }
      }

      // For other status updates, require owner or admin
      if (status !== 'returned' && !isOwner && !isAdmin) {
        return NextResponse.json(
          { success: false, error: { code: 'FORBIDDEN', message: 'Not authorized to modify this item' } },
          { status: 403 }
        );
      }

      // Check terminal status
      if (TERMINAL_STATUSES.includes(item.status as ItemStatus)) {
        return NextResponse.json(
          { success: false, error: { code: 'TERMINAL_STATUS', message: `Cannot change status. Item is in terminal state: ${item.status}` } },
          { status: 400 }
        );
      }

      // Check valid transition
      const allowedTransitions = STATUS_TRANSITIONS[item.status as ItemStatus];
      if (!allowedTransitions.includes(status as ItemStatus)) {
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_STATUS_TRANSITION', message: `Invalid transition from '${item.status}' to '${status}'` } },
          { status: 400 }
        );
      }

      item.status = status;
    }

    // Update mutable fields
    if (title !== undefined) item.title = title;
    if (description !== undefined) item.description = description;
    if (securityQuestion !== undefined) item.securityQuestion = securityQuestion;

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
    });
  } catch (error) {
    console.error('Update item error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to update item' } },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      );
    }

    await dbConnect();
    const { id } = await params;

    const item = await Item.findById(id);
    if (!item) {
      return NextResponse.json(
        { success: false, error: { code: 'ITEM_NOT_FOUND', message: 'Item not found' } },
        { status: 404 }
      );
    }

    // Check authorization
    const isOwner = item.reporterId.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';
    
    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'Not authorized to delete this item' } },
        { status: 403 }
      );
    }

    await Item.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      data: { message: 'Item deleted successfully' },
    });
  } catch (error) {
    console.error('Delete item error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to delete item' } },
      { status: 500 }
    );
  }
}

