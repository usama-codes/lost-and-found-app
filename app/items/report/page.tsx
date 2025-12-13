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
  const [success, setSuccess] = useState(false);

  const validateForm = () => {
    if (!formData.title || !formData.category || !formData.description || !formData.location || !formData.date) {
      setError('Please fill in all required fields');
      return false;
    }

    if (formData.description.length > 1000) {
      setError('Description must be 1000 characters or less');
      return false;
    }

    // Validate image types if images are provided
    if (images.length > 0) {
      for (const image of images) {
        if (!image.startsWith('data:image/')) {
          setError('Invalid image format. Please upload PNG or JPG images only.');
          return false;
        }
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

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

      // Show success message
      setSuccess(true);
      
      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (error) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const showVerificationFields = itemType === 'found' && 
    !['ID Cards & Documents', 'Wallets & Cash'].includes(formData.category);

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">Report an Item</h1>

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            {itemType === 'found' ? 'Found item reported successfully! Redirecting to dashboard...' : 'Lost item reported successfully! Redirecting to dashboard...'}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6 border border-gray-200">
          {/* Item Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Item Type *
            </label>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setItemType('found')}
                className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                  itemType === 'found'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                }`}
              >
                I Found Something
              </button>
              <button
                type="button"
                onClick={() => setItemType('lost')}
                className={`flex-1 py-3 px-4 rounded-lg font-medium transition-colors ${
                  itemType === 'lost'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
                }`}
              >
                I Lost Something
              </button>
            </div>
          </div>

          {/* Item Name */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Item Name *
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
              placeholder="e.g., Laptop, ID Card, Wallet"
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
              rows={4}
              placeholder="Provide detailed description of the item..."
              required
              maxLength={1000}
            />
            <p className="mt-1 text-xs text-gray-500">{formData.description.length}/1000 characters</p>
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
              {itemType === 'found' ? 'Location Found' : 'Location Lost'} *
            </label>
            <input
              type="text"
              id="location"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
              placeholder={itemType === 'found' ? 'e.g., Library 2nd Floor' : 'e.g., Cafeteria'}
              required
            />
          </div>

          {/* Date */}
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
              {itemType === 'found' ? 'Date Found' : 'Date Lost'} *
            </label>
            <input
              type="date"
              id="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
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
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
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
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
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
          <div className="flex gap-4 pt-4">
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
              className="flex-1 py-3 px-4 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
            >
              {loading ? 'Submitting...' : itemType === 'found' ? 'Submit Found Item' : 'Submit Lost Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

