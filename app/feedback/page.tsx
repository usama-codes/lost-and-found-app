'use client';

import Navbar from '@/components/Navbar';
import FeedbackForm from '@/components/FeedbackForm';
import { useState } from 'react';

export default function FeedbackPage() {
  const [showSuccess, setShowSuccess] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Help Us Improve 💬
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Your feedback is valuable! Whether you've found a bug, have a feature request, or just want to share your experience, we'd love to hear from you.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-4xl mb-3">🐛</div>
            <h3 className="font-semibold text-gray-800 mb-2">Bug Reports</h3>
            <p className="text-sm text-gray-600">Found something broken? Let us know so we can fix it.</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-4xl mb-3">✨</div>
            <h3 className="font-semibold text-gray-800 mb-2">Feature Requests</h3>
            <p className="text-sm text-gray-600">Have an idea? Share your feature suggestions with us.</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-4xl mb-3">👏</div>
            <h3 className="font-semibold text-gray-800 mb-2">Praise & Suggestions</h3>
            <p className="text-sm text-gray-600">Enjoying the platform? Tell us what you love most!</p>
          </div>
        </div>

        {/* Feedback Form */}
        <FeedbackForm onSuccess={() => setShowSuccess(true)} />

        {/* Info Box */}
        <div className="mt-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">📋 What to Include</h3>
          <ul className="text-sm text-blue-800 space-y-1 ml-4">
            <li>✓ Clear and descriptive subject line</li>
            <li>✓ Detailed explanation of your feedback</li>
            <li>✓ Steps to reproduce (for bug reports)</li>
            <li>✓ Your rating of the experience</li>
            <li>✓ Contact permission for follow-up</li>
          </ul>
        </div>
      </div>
    </div>
  );
}