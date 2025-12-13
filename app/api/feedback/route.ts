import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Feedback from '@/models/Feedback';

export async function GET() {
  try {
    await dbConnect();
    const feedbacks = await Feedback.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json(feedbacks);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch feedbacks';
    console.error('Error fetching feedbacks:', errorMessage);
    return NextResponse.json(
      { error: 'Failed to fetch feedbacks' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validation
    if (!body.name?.trim() || !body.email?.trim() || !body.subject?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Subject length validation
    if (body.subject.length < 5 || body.subject.length > 100) {
      return NextResponse.json(
        { error: 'Subject must be between 5 and 100 characters' },
        { status: 400 }
      );
    }

    // Message length validation
    if (body.message.length < 10 || body.message.length > 1000) {
      return NextResponse.json(
        { error: 'Message must be between 10 and 1000 characters' },
        { status: 400 }
      );
    }

    // Rating validation
    const rating = parseInt(body.rating, 10);
    if (isNaN(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    await dbConnect();

    // Create feedback record
    const feedback = await Feedback.create({
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      category: body.category || 'general',
      subject: body.subject.trim(),
      message: body.message.trim(),
      rating: rating,
      agreeToContact: body.agreeToContact === true,
      status: 'new',
    });

    // Log to console (for development)
    console.log('📬 New Feedback Received:');
    console.log(`Name: ${body.name.trim()}`);
    console.log(`Email: ${body.email.trim()}`);
    console.log(`Category: ${body.category}`);
    console.log(`Subject: ${body.subject.trim()}`);
    console.log(`Rating: ${rating}/5`);
    console.log(`Message: ${body.message.trim()}`);
    console.log(`Contact Agreement: ${body.agreeToContact}`);
    console.log('---');

    return NextResponse.json(
      {
        success: true,
        message: 'Feedback submitted successfully',
        feedbackId: feedback._id,
      },
      { status: 201 }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to submit feedback';
    console.error('Error submitting feedback:', errorMessage);
    return NextResponse.json(
      { error: errorMessage || 'Failed to submit feedback' },
      { status: 500 }
    );
  }
}