"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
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

interface Item {
  _id: string;
  title: string;
  description: string;
  location: string;
  categoryId: {
    _id: string;
    name: string;
  };
  reporterId: {
    _id: string;
  };
  securityQuestion?: string;
  status: string;
}

export default function EditItemPage() {
  const params = useParams();
  const router = useRouter();
  const { user, token, isLoading, isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [item, setItem] = useState<Item | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/auth");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    const fetchData = async () => {
      const [itemRes, catRes] = await Promise.all([
        api.get<{ item: Item }>(`/items/${params.id}`),
        api.get<{ categories: Category[] }>("/categories"),
      ]);

      if (itemRes.success && itemRes.data) {
        const fetchedItem = itemRes.data.item;
        
        // Check if user is the owner
        if (user && fetchedItem.reporterId._id !== user.id) {
          addToast({
            title: "Unauthorized",
            description: "You can only edit your own items",
            type: "error",
          });
          router.push(`/items/${params.id}`);
          return;
        }

        setItem(fetchedItem);
        setTitle(fetchedItem.title);
        setDescription(fetchedItem.description);
        setSecurityQuestion(fetchedItem.securityQuestion || "");
      } else {
        addToast({
          title: "Error",
          description: "Item not found",
          type: "error",
        });
        router.push("/items");
      }

      if (catRes.success && catRes.data) {
        setCategories(catRes.data.categories);
      }

      setLoading(false);
    };

    if (isAuthenticated && user) {
      fetchData();
    }
  }, [params.id, isAuthenticated, user, router, addToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) return;

    setSaving(true);

    const response = await api.patch<{ item: Item }>(
      `/items/${params.id}`,
      {
        title,
        description,
        securityQuestion: securityQuestion || undefined,
        securityAnswer: securityAnswer || undefined,
      },
      token
    );

    setSaving(false);

    if (response.success) {
      addToast({
        title: "Success!",
        description: "Item updated successfully",
        type: "success",
      });
      router.push(`/items/${params.id}`);
    } else {
      addToast({
        title: "Error",
        description: response.error?.message || "Failed to update item",
        type: "error",
      });
    }
  };

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-[var(--muted)]">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated || !item) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">
            Edit Item
          </h1>
          <p className="text-[var(--muted)] mt-1">
            Update the details of your found item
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
                  placeholder="Describe the item in detail..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={4}
                  className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] placeholder-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)] focus:border-transparent transition-all duration-200 resize-none"
                />
              </div>

              {/* Location (read-only) */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Location (cannot be changed)
                </label>
                <div className="px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--muted)]">
                  {item.location}
                </div>
              </div>

              {/* Category (read-only) */}
              <div>
                <label className="block text-sm font-medium text-[var(--foreground)] mb-1.5">
                  Category (cannot be changed)
                </label>
                <div className="px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--muted)]">
                  {item.categoryId?.name || "Unknown"}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Question */}
          <Card className="mt-6">
            <CardHeader>
              <h2 className="font-semibold">Security Question</h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Update the verification question for ownership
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
                label="New Answer (leave blank to keep current)"
                placeholder="Enter new answer to update"
                value={securityAnswer}
                onChange={(e) => setSecurityAnswer(e.target.value)}
                hint="Only fill this if you want to change the answer"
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
              isLoading={saving}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

