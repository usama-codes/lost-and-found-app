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

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const fetchCategories = async () => {
      const response = await api.get<{ categories: Category[] }>("/categories");
      if (response.success && response.data) {
        setCategories(response.data.categories);
      }
    };

    fetchCategories();
  }, []);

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

    setLoading(true);

    const response = await api.post<{ item: { _id: string } }>(
      "/items",
      {
        title,
        description,
        categoryId,
        location,
        securityQuestion: securityQuestion || undefined,
        securityAnswer: securityAnswer || undefined,
        images: [],
      },
      token
    );

    setLoading(false);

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
              <Input
                label="Item Title"
                placeholder="e.g., Blue Backpack, iPhone 14 Pro, Student ID Card"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Description
                </label>
                <textarea
                  placeholder="Describe the item in detail - color, brand, any distinguishing features..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={4}
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)] focus:border-transparent transition-all duration-200 resize-none"
                />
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
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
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
