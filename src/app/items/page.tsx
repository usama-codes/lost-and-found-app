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
  status: "found" | "claimed" | "verified" | "returned" | "discarded";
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
  found: "bg-blue-100 text-blue-800",
  claimed: "bg-yellow-100 text-yellow-800",
  verified: "bg-purple-100 text-purple-800",
  returned: "bg-green-100 text-green-800",
  discarded: "bg-gray-100 text-gray-800",
};

export default function ItemsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("");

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

      let endpoint = "/items?";
      if (selectedCategory) endpoint += `categoryId=${selectedCategory}&`;
      if (selectedStatus) endpoint += `status=${selectedStatus}&`;
      if (search) endpoint += `search=${encodeURIComponent(search)}&`;

      const response = await api.get<{ items: Item[] }>(endpoint);

      if (response.success && response.data) {
        setItems(response.data.items);
      }

      setLoading(false);
    };

    const debounce = setTimeout(fetchItems, 300);
    return () => clearTimeout(debounce);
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
                className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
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
                className="w-full px-4 py-2.5 rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary-light)]"
              >
                <option value="">All Statuses</option>
                <option value="found">Found</option>
                <option value="claimed">Claimed</option>
                <option value="verified">Verified</option>
                <option value="returned">Returned</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Items Grid */}
        {loading ? (
          <div className="text-center py-12 text-[var(--muted)]">
            Loading items...
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="w-16 h-16 mx-auto text-[var(--muted)] mb-4"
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
            <h3 className="text-lg font-medium text-[var(--foreground)] mb-2">
              No items found
            </h3>
            <p className="text-[var(--muted)]">
              Try adjusting your search filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item, index) => (
              <Link key={item._id} href={`/items/${item._id}`}>
                <Card
                  hover
                  className="h-full overflow-hidden animate-slide-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  {/* Image */}
                  <div className="h-48 bg-[var(--input-bg)] relative">
                      {item.originalImages && item.originalImages.length > 0 && item.originalImages[0] ? (
                        <img
                          src={item.originalImages[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">
                        <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    <span
                      className={`absolute top-3 right-3 px-2 py-1 rounded-full text-xs font-medium capitalize ${statusColors[item.status]}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <CardContent className="py-4">
                    <div className="text-xs text-[var(--primary)] font-medium mb-1">
                      {item.categoryId?.name || "Uncategorized"}
                    </div>
                    <h3 className="font-semibold text-[var(--foreground)] mb-1 line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--muted)] mb-3 line-clamp-2">
                      {item.description}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                      <span className="flex items-center gap-1">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {item.location}
                      </span>
                      <span>
                        {new Date(item.submissionTime).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

