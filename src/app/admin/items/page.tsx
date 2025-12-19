"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toaster";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";

interface AdminItem {
  _id: string;
  title: string;
  status: string;
  location: string;
  submissionTime: string;
  reporterId?: { name?: string; email: string };
  categoryId?: { name: string };
}

export default function AdminItemsPage() {
  const { user, token, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<AdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [queryError, setQueryError] = useState<string | null>(null);
  const { addToast } = useToast();
  const { confirm } = useConfirmDialog();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace("/auth");
      } else if (user?.role !== "admin") {
        router.replace("/");
      }
    }
  }, [isLoading, isAuthenticated, user, router]);

  const loadItems = async (opts?: { q?: string }) => {
    if (!token || !isAuthenticated || user?.role !== "admin") return;
    setLoading(true);
    const q = opts?.q ?? query;
    const endpoint =
      q && q.trim().length > 0
        ? `/admin/items?q=${encodeURIComponent(q)}`
        : "/admin/items";
    const res = await api.get<{ items: AdminItem[] }>(endpoint, token);
    if (res.success && res.data) {
      setItems(res.data.items);
      setQueryError(null);
    } else if (res.error?.code === "INVALID_QUERY") {
      setQueryError(res.error.message);
      setItems([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, isAuthenticated, user]);

  const handleDelete = async (itemId: string) => {
    if (!token) return;
    const confirmed = await confirm({
      title: "Delete Item",
      message:
        "Are you sure you want to delete this item? This action cannot be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
      variant: "danger",
    });
    if (!confirmed) return;
    const res = await api.delete<{ message: string }>(
      "/admin/items",
      token,
      // @ts-expect-error: extra body via fetch override in client
      { body: JSON.stringify({ itemId }) }
    );
    if (res.success) {
      setItems((prev) => prev.filter((i) => i._id !== itemId));
      addToast({
        title: "Item deleted",
        description: "The item has been removed from the catalogue.",
        type: "success",
      });
    } else if (res.error?.message) {
      addToast({
        title: "Failed to delete",
        description: res.error.message,
        type: "error",
      });
    }
  };

  if (isLoading || !isAuthenticated || user?.role !== "admin") {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-[var(--foreground)] mb-4">
          Manage Items
        </h1>

        <div className="mb-6 space-y-2">
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <Input
              placeholder="Advanced search, e.g. status:found AND title~wallet"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Button onClick={() => loadItems()} size="sm">
              Apply Filter
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setQueryError(null);
                loadItems({ q: "" });
              }}
            >
              Clear
            </Button>
          </div>
          <p className="text-xs text-[var(--muted)]">
            Language:{" "}
            <code className="font-mono">
              status:found AND title~wallet OR (location~library AND
              reporter:nust@domain.com)
            </code>
            . Fields: <code>status</code>, <code>title</code>,{" "}
            <code>location</code>, <code>reporter</code>. <code>:</code> is
            equals, <code>~</code> is contains. Use quotes for spaces, e.g.{" "}
            <code>location~&quot;main library&quot;</code>.
          </p>
          {queryError && (
            <p className="text-xs text-red-500">Query error: {queryError}</p>
          )}
        </div>
        <Card>
          <CardHeader>
            <p className="text-sm text-[var(--muted)]">
              Review all reported items and remove those that are spam, abusive,
              or invalid.
            </p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 text-center text-[var(--muted)]">
                Loading items...
              </div>
            ) : items.length === 0 ? (
              <div className="py-8 text-center text-[var(--muted)]">
                No items found.
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item._id}
                    className="border border-[var(--card-border)] rounded-lg p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-[var(--foreground)]">
                        {item.title}
                      </p>
                      <p className="text-sm text-[var(--muted)]">
                        {item.location} ·{" "}
                        {item.categoryId?.name || "Uncategorized"}
                      </p>
                      <p className="text-xs text-[var(--muted)] mt-1">
                        Reporter:{" "}
                        {item.reporterId?.name || item.reporterId?.email}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Submitted:{" "}
                        {new Date(item.submissionTime).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-[var(--card)] text-[var(--foreground)] capitalize">
                        {item.status}
                      </span>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(item._id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
