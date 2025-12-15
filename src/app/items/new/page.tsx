"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/layout/navbar";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toaster";
import { api } from "@/lib/api";

interface Category {
  _id: string;
  name: string;
  description?: string;
  children?: Category[];
}

export default function NewItemPage() {
  const router = useRouter();
  const { token, isLoading, isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [location, setLocation] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await api.get<{ categories: Category[] }>("/categories");
        if (response.success && response.data) {
          setCategories(response.data.categories);
        } else {
          addToast({
            title: "Error",
            description: response.error?.message || "Failed to load categories",
            type: "error",
          });
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
        addToast({
          title: "Error",
          description: "Failed to load categories. Please refresh the page.",
          type: "error",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, [addToast]);

  const getFlatCategories = (cats: Category[]): Category[] => {
    let result: Category[] = [];
    for (const cat of cats) {
      result.push(cat);
      if (cat.children) {
        result = result.concat(getFlatCategories(cat.children));
      }
    }
    return result;
  };

  const flatCategories = getFlatCategories(categories);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (files.length + images.length > 3) {
      addToast({
        title: "Too many images",
        description: "You can upload a maximum of 3 images",
        type: "warning",
      });
      return;
    }

    setUploading(true);

    for (const file of files) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        addToast({
          title: "File too large",
          description: `${file.name} is larger than 5MB. Please compress the image.`,
          type: "warning",
        });
        continue;
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        addToast({
          title: "Invalid file type",
          description: `${file.name} is not a valid image file`,
          type: "warning",
        });
        continue;
      }

      // Convert to base64
      try {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          setImages((prev) => [...prev, base64]);
        };
        reader.onerror = () => {
          addToast({
            title: "Error",
            description: `Failed to read ${file.name}`,
            type: "error",
          });
        };
        reader.readAsDataURL(file);
      } catch (error) {
        addToast({
          title: "Error",
          description: `Failed to process ${file.name}`,
          type: "error",
        });
      }
    }

    setUploading(false);
    // Reset input
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      addToast({
        title: "Error",
        description: "You must be signed in to report an item",
        type: "error",
      });
      return;
    }

    // Validate length limits
    if (title.trim().length === 0) {
      addToast({
        title: "Validation Error",
        description: "Title is required",
        type: "error",
      });
      return;
    }

    if (title.length > 200) {
      addToast({
        title: "Validation Error",
        description: "Title must be 200 characters or less",
        type: "error",
      });
      return;
    }

    if (description.trim().length === 0) {
      addToast({
        title: "Validation Error",
        description: "Description is required",
        type: "error",
      });
      return;
    }

    if (description.length > 2000) {
      addToast({
        title: "Validation Error",
        description: "Description must be 2000 characters or less",
        type: "error",
      });
      return;
    }

    // Validate images
    if (images.length > 3) {
      addToast({
        title: "Validation Error",
        description: "Maximum 3 images allowed",
        type: "error",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<{ item: { _id: string } }>(
        "/items",
        {
          title: title.trim(),
          description: description.trim(),
          categoryId,
          location: location.trim(),
          securityQuestion: securityQuestion?.trim() || undefined,
          securityAnswer: securityAnswer?.trim() || undefined,
          images,
        },
        token
      );

      if (response.success && response.data) {
        addToast({
          title: "Success!",
          description: "Item reported successfully",
          type: "success",
        });
        router.push(`/items/${response.data.item._id}`);
      } else {
        addToast({
          title: "Error",
          description: response.error?.message || "Failed to report item",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Failed to submit item:", error);
      addToast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-[var(--muted)]">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            Report Found Item
          </h1>
          <p className="text-[var(--muted)] mt-1">
            Help reunite someone with their lost belongings
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Item Details</h2>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Title */}
              <div>
                <Input
                  label="Item Title"
                  placeholder="e.g., Blue Backpack, iPhone 14 Pro, Student ID Card"
                  value={title}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.length <= 200) {
                      setTitle(value);
                    }
                  }}
                  required
                  maxLength={200}
                />
                <p className="text-xs text-[var(--muted)] mt-1">
                  {title.length}/200 characters
                </p>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Description
                </label>
                <textarea
                  placeholder="Describe the item in detail - color, brand, any distinguishing features..."
                  value={description}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.length <= 2000) {
                      setDescription(value);
                    }
                  }}
                  required
                  rows={4}
                  maxLength={2000}
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)] focus:border-transparent transition-all duration-200 resize-none"
                />
                <p className="text-xs text-[var(--muted)] mt-1">
                  {description.length}/2000 characters
                </p>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)] cursor-pointer"
                >
                  <option value="">Select a category</option>
                  {flatCategories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <Input
                label="Where did you find it?"
                placeholder="e.g., SEECS Library, C1 Lecture Hall, Sports Complex"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />

              {/* Images */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Photos (optional, max 3)
                </label>
                <div className="grid grid-cols-3 gap-3 mb-3">
                  {images.map((image, index) => (
                    <div key={index} className="relative aspect-square">
                      <img
                        src={image}
                        alt={`Upload ${index + 1}`}
                        className="w-full h-full object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-sm hover:bg-red-600 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {images.length < 3 && (
                    <label className="aspect-square border-2 border-dashed border-[var(--input-border)] rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-[var(--primary)] transition-colors">
                      {uploading ? (
                        <div className="animate-spin w-6 h-6 border-2 border-[var(--primary)] border-t-transparent rounded-full" />
                      ) : (
                        <>
                          <svg className="w-6 h-6 text-[var(--muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                          <span className="text-xs text-[var(--muted)] mt-1">Add</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                        multiple
                      />
                    </label>
                  )}
                </div>
                <p className="text-xs text-[var(--muted)]">
                  Max 5MB per image. Supported: JPG, PNG, GIF, WebP
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Security Question */}
          <Card className="mt-6">
            <CardHeader>
              <h2 className="font-semibold">Security Question (Recommended)</h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Ask a question only the real owner would know. This helps verify ownership.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Security Question"
                placeholder="e.g., What stickers are on this laptop?"
                value={securityQuestion}
                onChange={(e) => setSecurityQuestion(e.target.value)}
              />
              <Input
                label="Expected Answer"
                placeholder="The answer you'll accept as correct"
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
                hint="Answers are case-insensitive"
              />
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="mt-6 flex gap-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              isLoading={loading}
            >
              Submit Report
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
