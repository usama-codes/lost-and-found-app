'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Navbar from '@/components/Navbar';
import ImageUpload from '@/components/ImageUpload';
import { CATEGORIES } from '@/lib/utils';

export default function ReportItemPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [itemType, setItemType] = useState<'lost' | 'found'>('found');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    location: '',
    date: new Date().toISOString().split('T')[0],
    verificationQuestion: '',
    verificationAnswer: '',
  });
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: itemType,
          ...formData,
          images,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to report item');
        return;
      }

      router.push('/dashboard');
    } catch (error) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const showVerificationFields = itemType === 'found' && 
    !['ID Cards & Documents', 'Wallets & Cash'].includes(formData.category);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Report an Item</h1>

        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6">
          {/* Item Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Item Type
            </label>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setItemType('found')}
                className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                  itemType === 'found'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                I Found Something
              </button>
              <button
                type="button"
                onClick={() => setItemType('lost')}
                className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                  itemType === 'lost'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                I Lost Something
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
              placeholder="e.g., Black iPhone 13 Pro"
              required
            />
          </div>

          {/* Category */}
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
              required
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
              rows={4}
              placeholder="Provide detailed description..."
              required
            />
          </div>

          {/* Images */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Images
            </label>
            <ImageUpload images={images} onChange={setImages} />
          </div>

          {/* Location */}
          <div>
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
              Location ({itemType === 'found' ? 'Where you found it' : 'Where you lost it'}) *
            </label>
            <input
              type="text"
              id="location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
              placeholder="e.g., Library 2nd Floor"
              required
            />
          </div>

          {/* Date */}
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
              Date ({itemType === 'found' ? 'When you found it' : 'When you lost it'}) *
            </label>
            <input
              type="date"
              id="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          {/* Verification Question (for non-self-identifying found items) */}
          {showVerificationFields && (
            <>
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Verification (Optional)
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Add a verification question to ensure the item goes to its rightful owner. This is optional but recommended for non-self-identifying items.
                </p>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="verificationQuestion" className="block text-sm font-medium text-gray-700 mb-2">
                      Verification Question
                    </label>
                    <input
                      type="text"
                      id="verificationQuestion"
                      value={formData.verificationQuestion}
                      onChange={(e) => setFormData({ ...formData, verificationQuestion: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                      placeholder="e.g., What color is the phone case?"
                    />
                  </div>

                  {formData.verificationQuestion && (
                    <div>
                      <label htmlFor="verificationAnswer" className="block text-sm font-medium text-gray-700 mb-2">
                        Answer
                      </label>
                      <input
                        type="text"
                        id="verificationAnswer"
                        value={formData.verificationAnswer}
                        onChange={(e) => setFormData({ ...formData, verificationAnswer: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                        placeholder="Enter the correct answer"
                        required={!!formData.verificationQuestion}
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

