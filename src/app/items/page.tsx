"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/layout/navbar";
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
  status: "found" | "claimed" | "returned" | "discarded";
  location: string;
  submissionTime: string;
  originalImages?: string[];
  categoryId: {
    _id: string;
    name: string;
  };
  reporterId: {
    name?: string;
    email: string;
  };
}

const statusColors = {
  found: "bg-[var(--info-bg)] text-[var(--info)] border border-[var(--info)]/20",
  claimed: "bg-[var(--warning-bg)] text-[var(--warning)] border border-[var(--warning)]/20",
  returned: "bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/20",
  discarded: "bg-[var(--surface)] text-[var(--text-tertiary)] border border-[var(--border)]",
};

export default function ItemsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20; // Load 20 items per page for better performance

  useEffect(() => {
    const fetchCategories = async () => {
      const response = await api.get<{ categories: Category[] }>("/categories");
      if (response.success && response.data) {
        setCategories(response.data.categories);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchItems = async () => {
      setLoading(true);

      let endpoint = `/items?page=${page}&limit=${limit}`;
      if (selectedCategory) endpoint += `&categoryId=${selectedCategory}`;
      if (selectedStatus) endpoint += `&status=${selectedStatus}`;
      if (search) endpoint += `&search=${encodeURIComponent(search)}`;

      const response = await api.get<{ 
        items: Item[];
        pagination: { page: number; limit: number; total: number; pages: number };
      }>(endpoint);

      if (response.success && response.data) {
        setItems(response.data.items);
        if (response.data.pagination) {
          setTotalPages(response.data.pagination.pages);
          setTotal(response.data.pagination.total);
        }
      }

      setLoading(false);
    };

    const debounce = setTimeout(fetchItems, search ? 300 : 0); // No delay on initial load
    return () => clearTimeout(debounce);
  }, [selectedCategory, selectedStatus, search, page]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [selectedCategory, selectedStatus, search]);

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

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-[var(--foreground)]">
              Found Items
            </h1>
            <p className="text-[var(--muted)] mt-1">
              Browse items that have been found on campus
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-8">
          <CardContent className="py-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                placeholder="Search items..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={selectedCategory || ""}
                onChange={(e) => setSelectedCategory(e.target.value || null)}
                className="w-full px-4 py-3 rounded-xl bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus)] focus:border-[var(--input-border-focus)] transition-all duration-200 hover:border-[var(--primary-border)] cursor-pointer"
              >
                <option value="">All Categories</option>
                {flatCategories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--input-border-focus)] focus:border-[var(--input-border-focus)] transition-all duration-200 hover:border-[var(--primary-border)] cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="found">Found</option>
                <option value="claimed">Claimed</option>
                <option value="returned">Returned</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Items Grid */}
        {loading ? (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-[var(--primary)] border-t-transparent mb-4"></div>
            <p className="text-[var(--text-secondary)] font-medium">Loading items...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 fade-in-up">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[var(--surface)] flex items-center justify-center">
              <svg
                className="w-10 h-10 text-[var(--text-tertiary)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">
              No items found
            </h3>
            <p className="text-[var(--text-tertiary)]">
              Try adjusting your search filters
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item, index) => (
                <Link key={item._id} href={`/items/${item._id}`} className="fade-in-up" style={{ animationDelay: `${index * 0.05}s` }}>
                  <Card
                    hover
                    className="h-full overflow-hidden group"
                  >
                    {/* Image */}
                    <div className="h-48 bg-[var(--surface)] relative overflow-hidden">
                        {item.originalImages && item.originalImages.length > 0 && item.originalImages[0] ? (
                          <img
                            src={item.originalImages[0]}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            loading="lazy"
                          />
                        ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--text-tertiary)]">
                          <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[var(--backdrop)]/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <span
                        className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-semibold capitalize backdrop-blur-sm ${statusColors[item.status]}`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <CardContent className="py-5">
                      <div className="text-xs text-[var(--primary)] font-semibold mb-2 uppercase tracking-wide">
                        {item.categoryId?.name || "Uncategorized"}
                      </div>
                      <h3 className="font-bold text-[var(--text-primary)] mb-2 line-clamp-1 text-lg group-hover:text-[var(--primary)] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] mb-4 line-clamp-2">
                        {item.description}
                      </p>
                      <div className="flex items-center justify-between text-xs text-[var(--text-tertiary)] pt-3 border-t border-[var(--divider)]">
                        <span className="flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-[var(--primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span className="font-medium">{item.location}</span>
                        </span>
                        <span className="font-medium">
                          {new Date(item.submissionTime).toLocaleDateString()}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || loading}
                >
                  Previous
                </Button>
                <span className="text-sm text-[var(--muted)] px-4">
                  Page {page} of {totalPages} ({total} items)
                </span>
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || loading}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

