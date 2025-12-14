import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Item } from '@/lib/models/Item';
import { User } from '@/lib/models/User';
import { getCurrentUser } from '@/lib/auth';

/**
 * Get contact information for an item.
 * Only accessible if:
 * - User is the claimant (person who verified/requested contact)
 * - User is the reporter (owner of the item)
 * - User is an admin
 */
export async function GET(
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

    // Check if user has access to contact info
    const isOwner = item.reporterId.toString() === user._id.toString();
    const isClaimant = item.claimantId && item.claimantId.toString() === user._id.toString();
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isClaimant && !isAdmin) {
      return NextResponse.json(
        { success: false, error: { code: 'FORBIDDEN', message: 'You do not have access to this contact information' } },
        { status: 403 }
      );
    }

    // Get reporter's WhatsApp number
    const reporter = await User.findById(item.reporterId);

    if (!reporter || !reporter.whatsappNumber) {
      return NextResponse.json(
        { success: false, error: { code: 'NOT_FOUND', message: 'Reporter has not set a WhatsApp number' } },
        { status: 404 }
      );
    }

    // Check if phone number is verified
    if (!reporter.whatsappNumberVerified) {
      return NextResponse.json(
        { success: false, error: { code: 'PHONE_NOT_VERIFIED', message: 'Reporter has not verified their phone number yet' } },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        whatsappNumber: reporter.whatsappNumber,
        reporterName: reporter.name,
      },
    });
  } catch (error) {
    console.error('Get contact info error:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to get contact information' } },
      { status: 500 }
    );
  }
}

