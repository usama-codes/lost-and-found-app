"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import ImageUpload from "@/components/ImageUpload";
import { CATEGORIES } from "@/lib/utils";

interface ValidationErrors {
  [key: string]: string;
}

export default function ReportItemPage() {
  const router = useRouter();
  const [itemType, setItemType] = useState<"lost" | "found">("found");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: (CATEGORIES[0] || "Electronics") as string,
    location: "",
    date: new Date().toISOString().split("T")[0],
    verificationQuestion: "",
    verificationAnswer: "",
  });
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {}
  );
  const [showModal, setShowModal] = useState(false);
  const [titleCharCount, setTitleCharCount] = useState(0);

  const showVerificationFields =
    itemType === "found" &&
    !["ID Cards & Documents", "Wallets & Cash"].includes(formData.category);
  const [success, setSuccess] = useState(false);

  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};

    // Title validation
    if (!formData.title.trim()) {
      errors.title = "Title is required";
    } else if (formData.title.length < 5) {
      errors.title = "Title must be at least 5 characters";
    } else if (formData.title.length > 100) {
      errors.title = "Title must not exceed 100 characters";
    }

    // Description validation
    if (!formData.description.trim()) {
      errors.description = "Description is required";
    } else if (formData.description.length < 10) {
      errors.description = "Description must be at least 10 characters";
    } else if (formData.description.length > 1000) {
      errors.description = "Description must be 1000 characters or less";
    }

    // Category validation
    if (!formData.category) {
      setError("Category is required");
      return false;
    }

    // Location validation
    if (!formData.location.trim()) {
      errors.location = "Location is required";
    }

    // Date validation
    if (!formData.date) {
      errors.date = "Date is required";
    }

    // Verification validation
    if (formData.verificationQuestion && !formData.verificationAnswer) {
      errors.verificationAnswer = "Answer is required if question is provided";
    }

    // Image validation
    if (images.length > 0) {
      for (const image of images) {
        if (!image.startsWith("data:image/")) {
          setError(
            "Invalid image format. Please upload PNG or JPG images only."
          );
          return false;
        }
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) {
      return;
    }

    if (images.length === 0) {
      setError("Please upload at least one image");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/items", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: itemType,
          ...formData,
          images,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to report item");
        setLoading(false);
        return;
      }

      setShowModal(true);
      setTimeout(() => {
        router.push("/dashboard");
      }, 2000);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "An unexpected error occurred";
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">
          Report an Item
        </h1>

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            {itemType === "found"
              ? "Found item reported successfully! Redirecting to dashboard..."
              : "Lost item reported successfully! Redirecting to dashboard..."}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Modal for Success */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-md mx-auto shadow-xl">
              <div className="text-center">
                <div className="text-5xl mb-4">✅</div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                  Success!
                </h2>
                <p className="text-gray-600 mb-4">
                  Your item has been reported successfully.
                </p>
                <div className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600"></div>
                  <span className="text-sm text-gray-600">
                    Redirecting to dashboard...
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-md p-6 space-y-6"
        >
          {/* Item Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Item Type *
            </label>
            <div className="flex gap-4">
              {(["lost", "found"] as const).map((type) => (
                <label key={type} className="flex items-center cursor-pointer">
                  <input
                    type="radio"
                    name="itemType"
                    value={type}
                    checked={itemType === type}
                    onChange={(e) =>
                      setItemType(e.target.value as "lost" | "found")
                    }
                    className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="ml-2 text-gray-700 capitalize font-medium">
                    {type}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Item Name */}
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Title *{" "}
              <span className="text-xs text-gray-500">(5-100 characters)</span>
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => {
                setFormData({ ...formData, title: e.target.value });
                setTitleCharCount(e.target.value.length);
                if (validationErrors.title)
                  setValidationErrors({ ...validationErrors, title: "" });
              }}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 ${
                validationErrors.title ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="e.g., Black iPhone 13 Pro"
              maxLength={100}
            />
            <div className="flex justify-between items-center mt-1">
              {validationErrors.title && (
                <p className="text-sm text-red-600">{validationErrors.title}</p>
              )}
              <span className="text-xs text-gray-500 ml-auto">
                {titleCharCount}/100
              </span>
            </div>
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Category *
            </label>
            <select
              id="category"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value as string })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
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
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Description *
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => {
                setFormData({ ...formData, description: e.target.value });
                if (validationErrors.description)
                  setValidationErrors({ ...validationErrors, description: "" });
              }}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 ${
                validationErrors.description
                  ? "border-red-500"
                  : "border-gray-300"
              }`}
              rows={4}
              placeholder="Provide detailed description..."
            />
            {validationErrors.description && (
              <p className="mt-1 text-sm text-red-600">
                {validationErrors.description}
              </p>
            )}
          </div>

          {/* Images */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Images{" "}
              {images.length > 0 && (
                <span className="text-xs text-gray-500">
                  ({images.length}/5)
                </span>
              )}
            </label>
            <ImageUpload images={images} onChange={setImages} />
          </div>

          {/* Location */}
          <div>
            <label
              htmlFor="location"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              {itemType === "found" ? "Location Found" : "Location Lost"} *
            </label>
            <input
              type="text"
              id="location"
              value={formData.location}
              onChange={(e) => {
                setFormData({ ...formData, location: e.target.value });
                if (validationErrors.location)
                  setValidationErrors({ ...validationErrors, location: "" });
              }}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 ${
                validationErrors.location ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="e.g., Library 2nd Floor"
            />
            {validationErrors.location && (
              <p className="mt-1 text-sm text-red-600">
                {validationErrors.location}
              </p>
            )}
          </div>

          {/* Date */}
          <div>
            <label
              htmlFor="date"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              {itemType === "found" ? "Date Found" : "Date Lost"} *
            </label>
            <input
              type="date"
              id="date"
              value={formData.date}
              onChange={(e) =>
                setFormData({ ...formData, date: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary text-gray-900 bg-white"
              max={new Date().toISOString().split("T")[0]}
            />
          </div>

          {/* Verification Fields */}
          {showVerificationFields && (
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Verification (Optional)
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Add a verification question to ensure the item goes to its
                rightful owner. This is optional but recommended for
                non-self-identifying items.
              </p>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="verificationQuestion"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Verification Question
                  </label>
                  <input
                    type="text"
                    id="verificationQuestion"
                    value={formData.verificationQuestion}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        verificationQuestion: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900"
                    placeholder="e.g., What color is the phone case?"
                  />
                </div>

                {formData.verificationQuestion && (
                  <div>
                    <label
                      htmlFor="verificationAnswer"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Answer
                    </label>
                    <input
                      type="text"
                      id="verificationAnswer"
                      value={formData.verificationAnswer}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          verificationAnswer: e.target.value,
                        });
                        if (validationErrors.verificationAnswer)
                          setValidationErrors({
                            ...validationErrors,
                            verificationAnswer: "",
                          });
                      }}
                      className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 ${
                        validationErrors.verificationAnswer
                          ? "border-red-500"
                          : "border-gray-300"
                      }`}
                      placeholder="Enter the correct answer"
                    />
                    {validationErrors.verificationAnswer && (
                      <p className="mt-1 text-sm text-red-600">
                        {validationErrors.verificationAnswer}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit Buttons */}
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
              className="flex-1 py-3 px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Submitting...</span>
                </>
              ) : (
                "Submit Report"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
