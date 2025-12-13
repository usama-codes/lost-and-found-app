"use client";

import { useState } from "react";
import { FeedbackFormData } from "@/lib/types";

interface FeedbackFormProps {
  onSuccess?: () => void;
}

export default function FeedbackForm({ onSuccess }: FeedbackFormProps) {
  const [formData, setFormData] = useState<FeedbackFormData>({
    name: "",
    email: "",
    category: "general",
    subject: "",
    message: "",
    rating: 5,
    agreeToContact: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  const [charCount, setCharCount] = useState(0);

  // Validation functions
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.subject.trim()) {
      newErrors.subject = "Subject is required";
    } else if (formData.subject.length < 5) {
      newErrors.subject = "Subject must be at least 5 characters";
    } else if (formData.subject.length > 100) {
      newErrors.subject = "Subject must not exceed 100 characters";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required";
    } else if (formData.message.length < 10) {
      newErrors.message = "Message must be at least 10 characters";
    } else if (formData.message.length > 1000) {
      newErrors.message = "Message must not exceed 1000 characters";
    }

    if (!formData.category) {
      newErrors.category = "Please select a category";
    }

    if (!formData.agreeToContact) {
      newErrors.agreeToContact = "You must agree to be contacted";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setFormData({ ...formData, message: text });
    setCharCount(text.length);

    if (errors.message) {
      setErrors({ ...errors, message: "" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ submit: data.error || "Failed to submit feedback" });
        setLoading(false);
        return;
      }

      setSuccess(true);
      setFormData({
        name: "",
        email: "",
        category: "general",
        subject: "",
        message: "",
        rating: 5,
        agreeToContact: false,
      });
      setCharCount(0);
      setErrors({});

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSuccess(false);
        onSuccess?.();
      }, 5000);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "An unexpected error occurred";
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const tooltips: Record<string, string> = {
    category:
      "Select the type of feedback: bug reports, feature requests, general feedback, or praise",
    rating:
      "Rate your overall experience with the Lost & Found Hub platform (1 = Poor, 5 = Excellent)",
    message:
      "Provide detailed feedback to help us improve. Be specific and constructive.",
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {success && (
        <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg flex items-center gap-2">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
          <span>Thank you! Your feedback has been submitted successfully.</span>
        </div>
      )}

      {errors.submit && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          {errors.submit}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-md p-8 space-y-6"
      >
        {/* Name Field */}
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Your Name *
          </label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => {
              setFormData({ ...formData, name: e.target.value });
              if (errors.name) setErrors({ ...errors, name: "" });
            }}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-gray-900 transition-colors ${
              errors.name ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="John Doe"
            maxLength={50}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        {/* Email Field */}
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Email Address *
          </label>
          <input
            type="email"
            id="email"
            value={formData.email}
            onChange={(e) => {
              setFormData({ ...formData, email: e.target.value });
              if (errors.email) setErrors({ ...errors, email: "" });
            }}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-gray-900 transition-colors ${
              errors.email ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="your.email@university.edu"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email}</p>
          )}
        </div>

        {/* Category Dropdown */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <label
              htmlFor="category"
              className="block text-sm font-medium text-gray-700"
            >
              Feedback Category *
            </label>
            <button
              type="button"
              className="relative"
              onMouseEnter={() => setShowTooltip("category")}
              onMouseLeave={() => setShowTooltip(null)}
            >
              <svg
                className="w-4 h-4 text-gray-400 hover:text-gray-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              {showTooltip === "category" && (
                <div className="absolute left-0 mt-2 w-48 bg-gray-900 text-white text-xs rounded py-1 px-2 z-10 bottom-full mb-2 pointer-events-none">
                  {tooltips.category}
                  <div className="absolute top-full left-2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-gray-900"></div>
                </div>
              )}
            </button>
          </div>
          <select
            id="category"
            value={formData.category}
            onChange={(e) => {
              setFormData({ ...formData, category: e.target.value as any });
              if (errors.category) setErrors({ ...errors, category: "" });
            }}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-gray-900 transition-colors ${
              errors.category ? "border-red-500" : "border-gray-300"
            }`}
          >
            <option value="general">General Feedback</option>
            <option value="bug">Bug Report</option>
            <option value="feature">Feature Request</option>
            <option value="praise">Praise</option>
            <option value="other">Other</option>
          </select>
          {errors.category && (
            <p className="mt-1 text-sm text-red-600">{errors.category}</p>
          )}
        </div>

        {/* Subject Field */}
        <div>
          <label
            htmlFor="subject"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Subject *{" "}
            <span className="text-xs text-gray-500">(5-100 characters)</span>
          </label>
          <input
            type="text"
            id="subject"
            value={formData.subject}
            onChange={(e) => {
              setFormData({ ...formData, subject: e.target.value });
              if (errors.subject) setErrors({ ...errors, subject: "" });
            }}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-gray-900 transition-colors ${
              errors.subject ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="Brief subject of your feedback"
            maxLength={100}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.subject && (
              <p className="text-sm text-red-600">{errors.subject}</p>
            )}
            <span className="text-xs text-gray-500 ml-auto">
              {formData.subject.length}/100
            </span>
          </div>
        </div>

        {/* Message Field with Character Counter */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <label
              htmlFor="message"
              className="block text-sm font-medium text-gray-700"
            >
              Message *{" "}
              <span className="text-xs text-gray-500">
                (10-1000 characters)
              </span>
            </label>
            <button
              type="button"
              className="relative"
              onMouseEnter={() => setShowTooltip("message")}
              onMouseLeave={() => setShowTooltip(null)}
            >
              <svg
                className="w-4 h-4 text-gray-400 hover:text-gray-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              {showTooltip === "message" && (
                <div className="absolute left-0 mt-2 w-48 bg-gray-900 text-white text-xs rounded py-1 px-2 z-10 bottom-full mb-2 pointer-events-none">
                  {tooltips.message}
                  <div className="absolute top-full left-2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-gray-900"></div>
                </div>
              )}
            </button>
          </div>
          <textarea
            id="message"
            value={formData.message}
            onChange={handleMessageChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-gray-900 transition-colors ${
              errors.message ? "border-red-500" : "border-gray-300"
            }`}
            rows={5}
            placeholder="Please provide detailed feedback..."
            maxLength={1000}
          />
          <div className="flex justify-between items-center mt-2">
            {errors.message && (
              <p className="text-sm text-red-600">{errors.message}</p>
            )}
            <div
              className={`text-xs ml-auto ${
                charCount > 900 ? "text-orange-600" : "text-gray-500"
              }`}
            >
              {charCount}/1000 characters
              {charCount > 900 && <span className="ml-1">⚠️</span>}
            </div>
          </div>
        </div>

        {/* Rating Field */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <label
              htmlFor="rating"
              className="block text-sm font-medium text-gray-700"
            >
              Overall Experience Rating *
            </label>
            <button
              type="button"
              className="relative"
              onMouseEnter={() => setShowTooltip("rating")}
              onMouseLeave={() => setShowTooltip(null)}
            >
              <svg
                className="w-4 h-4 text-gray-400 hover:text-gray-600"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              {showTooltip === "rating" && (
                <div className="absolute left-0 mt-2 w-48 bg-gray-900 text-white text-xs rounded py-1 px-2 z-10 bottom-full mb-2 pointer-events-none">
                  {tooltips.rating}
                  <div className="absolute top-full left-2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-gray-900"></div>
                </div>
              )}
            </button>
          </div>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setFormData({ ...formData, rating: star })}
                className="focus:outline-none transition-transform hover:scale-110"
              >
                <svg
                  className={`w-8 h-8 ${
                    star <= formData.rating
                      ? "text-yellow-400 fill-current"
                      : "text-gray-300"
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
                  />
                </svg>
              </button>
            ))}
            <span className="ml-2 text-sm text-gray-600">
              {formData.rating}/5
            </span>
          </div>
        </div>

        {/* Checkbox for Contact Agreement */}
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="agreeToContact"
            checked={formData.agreeToContact}
            onChange={(e) => {
              setFormData({ ...formData, agreeToContact: e.target.checked });
              if (errors.agreeToContact)
                setErrors({ ...errors, agreeToContact: "" });
            }}
            className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-2 focus:ring-primary cursor-pointer"
          />
          <label
            htmlFor="agreeToContact"
            className="text-sm text-gray-700 cursor-pointer"
          >
            I agree to be contacted regarding my feedback *
          </label>
        </div>
        {errors.agreeToContact && (
          <p className="text-sm text-red-600 -mt-4">{errors.agreeToContact}</p>
        )}

        {/* Submit Button with Loading State */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 px-4 btn-primary transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Submitting...</span>
              </>
            ) : (
              "Submit Feedback"
            )}
          </button>
          <button
            type="reset"
            onClick={() => {
              setFormData({
                name: "",
                email: "",
                category: "general",
                subject: "",
                message: "",
                rating: 5,
                agreeToContact: false,
              });
              setErrors({});
              setCharCount(0);
            }}
            className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  );
}
