import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Item from '@/models/Item';

export async function GET(
  request: Request,
  { params }: { params: any }
) {
  const { id } = (await params) as { id: string };
  await dbConnect();
  // populate reportedBy fields you'll use (name, badge)
  const item = await Item.findById(id).populate('reportedBy', 'name badge').lean();
  if (!item) {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 });
  }

  // Don't send verification answer to client
  const sanitizedItem = {
    ...item,
    verificationAnswer: undefined,
  };

  return NextResponse.json(sanitizedItem);
}

